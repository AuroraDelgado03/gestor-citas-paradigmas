'use strict';

const ConsultaMedicaService = require('../services/ConsultaMedicaService');

class DoctorController {
  constructor() {
    this.obtenerCitasPendientes = this.obtenerCitasPendientes.bind(this);
    this.obtenerExpediente = this.obtenerExpediente.bind(this);
    this.registrarConsulta = this.registrarConsulta.bind(this);
  }

  // GET /api/doctor/citas-pendientes
  async obtenerCitasPendientes(req, res, next) {
    try {
      const idDoctor = req.usuario.idUsuario;
      const citas = await ConsultaMedicaService.obtenerCitasPendientes(idDoctor);
      res.json({ ok: true, citas });
    } catch (err) {
      next(err);
    }
  }

  // GET /api/doctor/expediente/:idPaciente
  async obtenerExpediente(req, res, next) {
    try {
      const idDoctor = req.usuario.idUsuario;
      const idPaciente = Number(req.params.idPaciente);
      const expediente = await ConsultaMedicaService.obtenerExpediente(idPaciente, idDoctor);
      res.json({ ok: true, expediente });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/doctor/consulta
  async registrarConsulta(req, res, next) {
    try {
      const idDoctor = req.usuario.idUsuario;
      const { idCita, motivo, diagnostico, observaciones,
              recetaMedicamentos, recetaDosis, recetaIndicaciones } = req.body;

      if (!idCita || !motivo || !diagnostico) {
        return res.status(400).json({ ok: false, mensaje: 'idCita, motivo y diagnóstico son requeridos' });
      }

      const resultado = await ConsultaMedicaService.registrarConsulta({
        idCita, idDoctor, motivo, diagnostico, observaciones,
        recetaMedicamentos, recetaDosis, recetaIndicaciones,
      });

      res.status(201).json({ ok: true, mensaje: 'Consulta registrada correctamente', ...resultado });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new DoctorController();
