'use strict';

const DoctorRepository = require('../repositories/DoctorRepository');
const ConsultaMedicaRepository = require('../repositories/ConsultaMedicaRepository');
const ConsultaMedica = require('../models/ConsultaMedica');

class ConsultaMedicaService {
  constructor() {
    this.obtenerCitasPendientes = this.obtenerCitasPendientes.bind(this);
    this.obtenerExpediente = this.obtenerExpediente.bind(this);
    this.registrarConsulta = this.registrarConsulta.bind(this);
  }

  // Obtiene citas pendientes del doctor autenticado.
  async obtenerCitasPendientes(idDoctor) {
    return DoctorRepository.obtenerCitasPendientes(idDoctor);
  }

  // Obtiene el expediente clínico de un paciente (solo para doctores).
  async obtenerExpediente(idPaciente, idDoctor) {
    return DoctorRepository.obtenerExpediente(idPaciente, idDoctor);
  }

  // Registra una consulta médica y pasa la cita a REALIZADA.
  async registrarConsulta(datos) {
    const idConsulta = await ConsultaMedicaRepository.crear(new ConsultaMedica(datos).toJSON());
    return { idConsulta };
  }
}

module.exports = new ConsultaMedicaService();
