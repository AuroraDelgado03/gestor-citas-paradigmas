'use strict';

const AgendaService = require('../services/AgendaService');
const Database = require('../config/database');
const AuthService = require('../services/AuthService');

class RecepcionistaController {
  constructor() {
    this.consultarPacientes = this.consultarPacientes.bind(this);
    this.registrarPaciente = this.registrarPaciente.bind(this);
    this.consultarDoctoresPorEspecialidad = this.consultarDoctoresPorEspecialidad.bind(this);
    this.consultarDisponibilidad = this.consultarDisponibilidad.bind(this);
    this.consultarHorariosDoctor = this.consultarHorariosDoctor.bind(this);
  }

  async consultarPacientes(_req, res) {
    try {
      const usuarios = await Database.query(
        'SELECT id_usuario AS idUsuario, nombre, correo, telefono FROM usuarios WHERE rol = ? AND activo = 1 ORDER BY nombre, id_usuario',
        ['PACIENTE']
      );
      res.json({ ok: true, usuarios });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  // POST /api/recepcion/pacientes (Registro manual de paciente en recepción)
  async registrarPaciente(req, res) {
    try {
      const paciente = await AuthService.registrarPacientePropio(req.body);
      res.status(201).json({ ok: true, mensaje: 'Paciente registrado exitosamente por Recepción', paciente });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ ok: false, error: 'El correo o CURP ya se encuentra registrado' });
      }
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  // GET /api/recepcion/catalogos/doctores?especialidadId=X
  async consultarDoctoresPorEspecialidad(req, res) {
    try {
      const { especialidadId } = req.query;
      let query = `
        SELECT d.id_usuario AS id_doctor, u.nombre, e.id_especialidad, e.nombre AS especialidad
        FROM doctores d
        JOIN usuarios u ON d.id_usuario = u.id_usuario
        JOIN especialidades e ON d.id_especialidad = e.id_especialidad
        WHERE u.activo = 1
      `;
      const params = [];

      if (especialidadId) {
        query += ` AND d.id_especialidad = ?`;
        params.push(especialidadId);
      }

      const doctores = await Database.query(query, params);
      res.json({ ok: true, doctores });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  async consultarDisponibilidad(req, res) {
    try {
      const bloques = await AgendaService.consultarDisponibilidad(req.params.idDoctor, req.query.fecha);
      res.json({ ok: true, bloques });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }

  // GET /api/recepcion/horarios-doctor/:idDoctor
  async consultarHorariosDoctor(req, res) {
    try {
      const { idDoctor } = req.params;
      const horarios = await Database.query(
        `SELECT id_horario, dia_semana, hora_inicio, hora_fin 
        FROM horarios_doctor 
        WHERE id_doctor = ? 
        ORDER BY dia_semana, hora_inicio`,
        [idDoctor]
      );
      res.json({ ok: true, horarios });
    } catch (error) {
      res.status(error.statusCode || 500).json({ ok: false, error: error.message });
    }
  }
}

module.exports = new RecepcionistaController();
