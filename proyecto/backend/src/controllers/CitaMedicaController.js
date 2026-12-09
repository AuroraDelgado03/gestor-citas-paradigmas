'use strict';

const CitaMedicaService = require('../services/CitaMedicaService');
const PagoSimuladoService = require('../services/PagoSimuladoService');

class CitaMedicaController {
  constructor() {
    this.agendarCita = this.agendarCita.bind(this);
    this.cancelarPorPaciente = this.cancelarPorPaciente.bind(this);
    this.cancelarPorRecepcion = this.cancelarPorRecepcion.bind(this);
    this.cancelarEspecial = this.cancelarEspecial.bind(this);
    this.registrarPago = this.registrarPago.bind(this);
  }

  async verificarReferencia(req, res, next) {
    try {
      const { referenciaBancaria, monto, montoAnticipo } = req.body || {};
      const pago = await PagoSimuladoService.verificar(referenciaBancaria, monto ?? montoAnticipo);
      res.json({ ok: true, pago });
    } catch (error) {
      next(error);
    }
  }

  // POST /api/citas
  async agendarCita(req, res) {
    try {
      const { idPaciente, idDoctor, fechaHora, referenciaBancaria, montoAnticipo, montoTotal } = req.body;
      const idRecepcionista = req.usuario?.rol === 'RECEPCIONISTA' ? req.usuario.idUsuario : null;
      // Si el usuario autenticado es PACIENTE, tomamos su ID directamente del token/sesión
      const pacienteIdFinal = req.usuario?.rol === 'PACIENTE' ? req.usuario.idUsuario : idPaciente;

      const nuevaCita = await CitaMedicaService.agendarCita({
        idPaciente: pacienteIdFinal,
        idDoctor,
        idRecepcionista,
        fechaHora,
        referenciaBancaria,
        montoAnticipo,
        montoTotal
      });

      res.status(201).json({
        ok: true,
        mensaje: 'Cita agendada. Anticipo simulado verificado.',
        cita: nuevaCita
      });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  // PUT /api/citas/:id/cancelar-paciente
  async cancelarPorPaciente(req, res) {
    try {
      const { id } = req.params;
      const idPaciente = req.usuario.idUsuario; // Obtenido del middleware de autenticación

      const resultado = await CitaMedicaService.cancelarPorPaciente(id, idPaciente);
      res.status(200).json({ ok: true, ...resultado });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  async cancelarPorRecepcion(req, res) {
    try {
      const resultado = await CitaMedicaService.cancelarOrdinaria(req.params.id, {
        idRecepcionista: req.usuario.idUsuario,
      });
      res.json({ ok: true, ...resultado });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  // PUT /api/citas/:id/cancelar-especial
  async cancelarEspecial(req, res) {
    try {
      const { id } = req.params;
      if (!req.usuario.permisoCancelacionEspecial) {
        return res.status(403).json({ ok: false, error: 'Tu cuenta no tiene permiso de cancelación especial' });
      }
      const { motivo, canceladaPor } = req.body; // canceladaPor: 'RECEPCIONISTA' o 'DOCTOR'
      const idRecepcionista = req.usuario.idUsuario;

      const resultado = await CitaMedicaService.cancelarEspecialRecepcion(id, idRecepcionista, motivo, canceladaPor);
      res.status(200).json({ ok: true, ...resultado });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  async consultarResumenPago(req, res, next) {
    try {
      const cita = await CitaMedicaService.consultarResumenPago(req.params.id);
      res.json({ ok: true, cita });
    } catch (error) {
      next(error);
    }
  }

  // PUT /api/citas/:id/pagar
  async registrarPago(req, res) {
    try {
      const { id } = req.params;
      const idRecepcionista = req.usuario.idUsuario;

      const { metodo, referenciaBancaria } = req.body || {};
      const resultado = await CitaMedicaService.registrarPagoRestante(id, idRecepcionista, { metodo, referenciaBancaria });
      res.status(200).json({ ok: true, ...resultado });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }
}

module.exports = new CitaMedicaController();
