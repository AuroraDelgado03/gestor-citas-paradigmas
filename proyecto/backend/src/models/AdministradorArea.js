'use strict';

const Usuario = require('./Usuario');
const Doctor = require('./Doctor');
const Paciente = require('./Paciente');
const Recepcionista = require('./Recepcionista');

class AdministradorArea extends Usuario {
  #areaEspecialidad;
  #idEspecialidad;

  constructor({ idEspecialidad = null, areaEspecialidad = '', ...datos }) {
    super({ ...datos, rol: 'ADMIN_AREA' });
    this.#idEspecialidad = idEspecialidad ? Number(idEspecialidad) : null;
    this.#areaEspecialidad = areaEspecialidad ? String(areaEspecialidad).trim() : '';
  }

  get idEspecialidad() {
    return this.#idEspecialidad;
  }

  get areaEspecialidad() {
    return this.#areaEspecialidad;
  }

  registrarDoctor(datos) {
    const doctor = new Doctor({ ...datos, idEspecialidad: this.#idEspecialidad });
    doctor.validarDatosBasicos();
    if (!this.#idEspecialidad) {
      throw Usuario.errorValidacion('El administrador no tiene un área de especialidad asignada');
    }
    return {
      usuario: doctor,
      idEspecialidad: this.#idEspecialidad,
      cedulaProfesional: datos.cedulaProfesional ? String(datos.cedulaProfesional).trim() : null,
      horarios: Array.isArray(datos.horarios) ? datos.horarios : [],
    };
  }

  registrarRecepcionista(datos) {
    const recepcionista = new Recepcionista({ ...datos, idEspecialidad: this.#idEspecialidad });
    recepcionista.validarDatosBasicos();
    return {
      usuario: recepcionista,
      idEspecialidad: this.#idEspecialidad,
      permisoCancelacionEspecial: Boolean(datos.permisoCancelacionEspecial),
    };
  }

  registrarPaciente(datos) {
    const paciente = new Paciente(datos);
    paciente.validarDatosBasicos();
    const curp = datos.curp ? String(datos.curp).trim().toUpperCase() : '';
    if (!curp || curp.length !== 18) {
      throw Usuario.errorValidacion('La CURP es obligatoria y debe tener 18 caracteres');
    }
    return {
      usuario: paciente,
      curp,
    };
  }

  toJSON() {
    return {
      ...super.toJSON(),
      idEspecialidad: this.#idEspecialidad,
      areaEspecialidad: this.#areaEspecialidad,
    };
  }
}

module.exports = AdministradorArea;
