'use strict';

const Database = require('../config/database');

class PagoSimuladoService {
  async verificar(referenciaBancaria, monto, executor = Database.getPool()) {
    const referencia = typeof referenciaBancaria === 'string' ? referenciaBancaria.trim().toUpperCase() : '';
    if (!referencia || referencia.length > 64) {
      throw Object.assign(new Error('Ingresa un folio bancario simulado válido'), { statusCode: 400 });
    }

    const [[pago]] = await executor.execute(
      'SELECT referencia, monto, estado, id_cita FROM pagos_simulados WHERE referencia = ?',
      [referencia]
    );
    if (!pago) {
      throw Object.assign(new Error('La referencia no existe en el banco simulado'), { statusCode: 404 });
    }
    if (pago.estado !== 'CONFIRMADO') {
      throw Object.assign(new Error('El pago simulado todavía está pendiente'), { statusCode: 422 });
    }
    if (pago.id_cita !== null) {
      throw Object.assign(new Error('La referencia ya se utilizó en otra cita'), { statusCode: 409 });
    }
    if (Number(pago.monto) !== Number(monto)) {
      throw Object.assign(new Error('El importe no coincide con el pago simulado'), { statusCode: 422 });
    }

    return { referencia: pago.referencia, monto: Number(pago.monto), estado: pago.estado };
  }

  async aplicar(connection, pago, idCita) {
    const [resultado] = await connection.execute(
      `UPDATE pagos_simulados SET id_cita = ?
       WHERE referencia = ? AND monto = ? AND estado = 'CONFIRMADO' AND id_cita IS NULL`,
      [idCita, pago.referencia, pago.monto]
    );
    if (!resultado.affectedRows) {
      throw Object.assign(new Error('La referencia ya no está disponible para esta cita'), { statusCode: 409 });
    }
  }
}

module.exports = new PagoSimuladoService();
