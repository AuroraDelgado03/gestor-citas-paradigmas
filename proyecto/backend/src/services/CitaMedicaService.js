'use strict';

const Database = require('../config/database');
const Doctor = require('../models/Doctor');
const CitaMedica = require('../models/CitaMedica');
const PagoSimuladoService = require('./PagoSimuladoService');

const metodosPago = new Map([
  ['TRANSFERENCIA', 'transferencia'],
  ['EFECTIVO', 'efectivo'],
  ['TARJETA_CREDITO', 'tarjeta de crédito'],
  ['TARJETA_DEBITO', 'tarjeta de débito'],
]);

class CitaMedicaService {
  constructor() {
    this.agendarCita = this.agendarCita.bind(this);
    this.cancelarPorPaciente = this.cancelarPorPaciente.bind(this);
    this.cancelarOrdinaria = this.cancelarOrdinaria.bind(this);
    this.cancelarEspecialRecepcion = this.cancelarEspecialRecepcion.bind(this);
    this.registrarPagoRestante = this.registrarPagoRestante.bind(this);
  }

  // REGLA DE NEGOCIO: Agendar Cita
  async agendarCita({ idPaciente, idDoctor, idRecepcionista = null, fechaHora, referenciaBancaria, montoAnticipo, montoTotal = 500.0 }) {
    const fechaCita = new Date(fechaHora);
    const ahora = new Date();
    if (!fechaHora || !Number.isFinite(fechaCita.getTime()) ||
        ![idPaciente, idDoctor].every(id => Number.isInteger(Number(id)) && Number(id) > 0)) {
      throw Object.assign(new Error('Indica un paciente, un doctor y una fecha válidos'), { statusCode: 400 });
    }

    // 1. Validación de Fecha Pasada y 48h de anticipación
    const horasDiferencia = (fechaCita.getTime() - ahora.getTime()) / (1000 * 60 * 60);
    if (horasDiferencia < 0) {
      const err = new Error('La fecha de la cita no puede ser pasada');
      err.statusCode = 400;
      throw err;
    }
    if (horasDiferencia < 48) {
      const err = new Error('La cita requiere al menos 48 horas de anticipación');
      err.statusCode = 400;
      throw err;
    }

    const anticipoMinimo = montoTotal * 0.20;
    if (!Number.isFinite(Number(montoAnticipo)) || !Number.isFinite(Number(montoTotal)) ||
        Number(montoTotal) <= 0 || Number(montoAnticipo) > Number(montoTotal) ||
        Number(montoAnticipo) < anticipoMinimo) {
      const err = new Error(`El anticipo debe ser igual o mayor al 20% del costo total ($${anticipoMinimo.toFixed(2)})`);
      err.statusCode = 400;
      throw err;
    }
    const pago = await PagoSimuladoService.verificar(referenciaBancaria, montoAnticipo);

    // 3. Validación de Horario Laboral del Doctor
    const horarioSemanal = await Database.query(
      'SELECT dia_semana, hora_inicio, hora_fin FROM horarios_doctor WHERE id_doctor = ?',
      [idDoctor]
    );
    const doctor = new Doctor({ idUsuario: Number(idDoctor), horarioSemanal });
    if (!doctor.agenda.estaEnHorarioLaboral(fechaCita)) {
      const err = new Error('El horario solicitado está fuera del horario laboral del doctor');
      err.statusCode = 400;
      throw err;
    }

    const connection = await Database.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute('SELECT id_usuario FROM doctores WHERE id_usuario = ? FOR UPDATE', [idDoctor]);
      const [empalmes] = await connection.execute(
        `SELECT id_cita FROM citas_medicas
         WHERE id_doctor = ? AND estado <> 'CANCELADA'
           AND fecha_hora < DATE_ADD(?, INTERVAL 30 MINUTE)
           AND DATE_ADD(fecha_hora, INTERVAL duracion_min MINUTE) > ? LIMIT 1`,
        [idDoctor, fechaCita, fechaCita]
      );
      if (empalmes.length) {
        throw Object.assign(new Error('El doctor ya tiene una cita en ese horario'), { statusCode: 409 });
      }
      const [result] = await connection.execute(
        `INSERT INTO citas_medicas 
          (id_paciente, id_doctor, id_recepcionista, fecha_hora, estado, monto_anticipo, monto_total, referencia_bancaria) 
         VALUES (?, ?, ?, ?, 'AGENDADA/PENDIENTE DE PAGO', ?, ?, ?)`,
        [idPaciente, idDoctor, idRecepcionista, fechaCita, pago.monto, montoTotal, pago.referencia]
      );

      await PagoSimuladoService.aplicar(connection, pago, result.insertId);
      await connection.commit();
      return new CitaMedica({
        idCita: result.insertId,
        idPaciente,
        idDoctor,
        idRecepcionista,
        fechaHora: fechaCita,
        montoAnticipo: pago.monto,
        montoTotal,
        referenciaBancaria: pago.referencia,
      });
    } catch (error) {
      await connection.rollback();
      if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        throw Object.assign(new Error('El paciente o el doctor no existe'), { statusCode: 404 });
      }
      if (error.code === 'ER_DUP_ENTRY') {
        const err = new Error('El doctor ya tiene una cita en ese horario');
        err.statusCode = 400;
        throw err;
      }
      throw error;
    } finally {
      connection.release();
    }
  }

  // REGLA DE NEGOCIO: Cancelar Cita por Paciente
  async cancelarPorPaciente(idCita, idPaciente) {
    return this.cancelarOrdinaria(idCita, { idPaciente });
  }

  async cancelarOrdinaria(idCita, { idPaciente = null, idRecepcionista = null }) {
    const [cita] = await Database.query(
      'SELECT estado, fecha_hora, monto_anticipo FROM citas_medicas WHERE id_cita = ? AND (? IS NULL OR id_paciente = ?)',
      [idCita, idPaciente, idPaciente]
    );
    if (!cita) throw Object.assign(new Error('Cita no encontrada'), { statusCode: 404 });
    const canceladaPor = idRecepcionista ? 'RECEPCIONISTA' : 'PACIENTE';
    const motivo = 'Cancelación ordinaria';
    const citaMedica = new CitaMedica({
      estado: cita.estado,
      fechaHora: cita.fecha_hora,
      montoAnticipo: cita.monto_anticipo,
    });
    citaMedica.cancelar({ canceladaPor, motivo, ordinaria: true });

    const result = await Database.query(
      `UPDATE citas_medicas
       SET estado = ?, cancelada_por = ?, motivo_cancelacion = ?,
           id_recepcionista = COALESCE(?, id_recepcionista), reembolso = ?
       WHERE id_cita = ? AND estado = ?`,
      [citaMedica.estado, canceladaPor, motivo, idRecepcionista, citaMedica.reembolso, idCita, cita.estado]
    );
    if (!result.affectedRows) {
      throw Object.assign(new Error('El estado de la cita cambió. Consulta la cita e inténtalo de nuevo'), { statusCode: 409 });
    }
    return { mensaje: 'Cita cancelada. Se registró el reembolso del anticipo.', reembolso: cita.monto_anticipo };
  }

  // REGLA DE NEGOCIO: Cancelación Especial (Recepcionista)
  async cancelarEspecialRecepcion(idCita, idRecepcionista, motivo, canceladaPor = 'RECEPCIONISTA') {
    if (typeof motivo !== 'string' || !motivo.trim() || motivo.length > 255 ||
        !['RECEPCIONISTA', 'DOCTOR'].includes(canceladaPor)) {
      throw Object.assign(new Error('Indica un origen y una justificación válidos'), { statusCode: 400 });
    }
    const rows = await Database.query(`SELECT * FROM citas_medicas WHERE id_cita = ?`, [idCita]);
    if (!rows || rows.length === 0) throw Object.assign(new Error('Cita no encontrada'), { statusCode: 404 });

    const citaData = rows[0];
    const cita = new CitaMedica({
      estado: citaData.estado,
      fechaHora: citaData.fecha_hora,
      montoAnticipo: citaData.monto_anticipo,
    });
    const justificacion = motivo.trim();
    cita.cancelar({ canceladaPor, motivo: justificacion });

    const result = await Database.query(
      `UPDATE citas_medicas
       SET estado = ?, cancelada_por = ?, motivo_cancelacion = ?, id_recepcionista = ?, reembolso = ?
       WHERE id_cita = ? AND estado = ?`,
      [cita.estado, canceladaPor, justificacion, idRecepcionista, cita.reembolso, idCita, citaData.estado]
    );
    if (!result.affectedRows) {
      throw Object.assign(new Error('El estado de la cita cambió'), { statusCode: 409 });
    }

    return { mensaje: 'Cancelación procesada exitosamente', reembolso: cita.reembolso ? citaData.monto_anticipo : 0 };
  }

  async consultarResumenPago(idCita) {
    const folio = Number(idCita);
    if (!/^\d+$/.test(idCita) || !Number.isSafeInteger(folio) || folio <= 0) {
      throw Object.assign(new Error('Ingresa un folio de cita válido'), { statusCode: 400 });
    }

    const [cita] = await Database.query(
      `SELECT c.id_cita AS idCita, c.fecha_hora AS fechaHora, c.estado,
              paciente.nombre AS paciente, doctor.nombre AS doctor, e.nombre AS especialidad,
              c.monto_total AS montoTotal, c.monto_anticipo AS montoAnticipo,
              c.monto_total - c.monto_anticipo AS saldo
       FROM citas_medicas c
       JOIN usuarios paciente ON paciente.id_usuario = c.id_paciente
       JOIN doctores d ON d.id_usuario = c.id_doctor
       JOIN usuarios doctor ON doctor.id_usuario = d.id_usuario
       JOIN especialidades e ON e.id_especialidad = d.id_especialidad
       WHERE c.id_cita = ?`,
      [folio]
    );
    if (!cita) throw Object.assign(new Error('Cita no encontrada'), { statusCode: 404 });
    const puedePagar = cita.estado === 'AGENDADA/PENDIENTE DE PAGO';
    return { ...cita, saldo: puedePagar ? Number(cita.saldo) : null, puedePagar };
  }

  async registrarPagoRestante(idCita, idRecepcionista, { metodo = 'EFECTIVO', referenciaBancaria } = {}) {
    if (!metodosPago.has(metodo)) {
      throw Object.assign(new Error('Selecciona un método de pago válido'), { statusCode: 400 });
    }

    const connection = await Database.getConnection();
    try {
      await connection.beginTransaction();
      const [[fila]] = await connection.execute(
        'SELECT estado, monto_total - monto_anticipo AS saldo FROM citas_medicas WHERE id_cita = ? FOR UPDATE',
        [idCita]
      );
      if (!fila) throw Object.assign(new Error('Cita no encontrada'), { statusCode: 404 });

      const cita = new CitaMedica({ estado: fila.estado });
      cita.liquidarPagoRestante();

      let referencia = null;
      if (metodo === 'TRANSFERENCIA') {
        const pago = await PagoSimuladoService.verificar(referenciaBancaria, fila.saldo, connection);
        await PagoSimuladoService.aplicar(connection, pago, idCita);
        referencia = pago.referencia;
      }

      await connection.execute(
        'INSERT INTO pagos_saldo (id_cita, monto, metodo, referencia_bancaria) VALUES (?, ?, ?, ?)',
        [idCita, fila.saldo, metodo, referencia]
      );
      await connection.execute(
        'UPDATE citas_medicas SET estado = ?, id_recepcionista = ? WHERE id_cita = ?',
        [cita.estado, idRecepcionista, idCita]
      );
      await connection.commit();

      return {
        mensaje: `Pago registrado por ${metodosPago.get(metodo)}. Estado actualizado a PAGADA.`,
        pago: { metodo, monto: Number(fila.saldo), referenciaBancaria: referencia },
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = new CitaMedicaService();
