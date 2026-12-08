'use strict';

const Usuario = require('./Usuario');
const AgendaMedico = require('./AgendaMedico');

class Doctor extends Usuario {
  #idEspecialidad;
  #especialidad;
  #cedulaProfesional;
  #agenda;

  constructor({ idEspecialidad, especialidad, cedulaProfesional, horarioSemanal, ...datos }) {
    super({ ...datos, rol: 'DOCTOR' });
    this.#idEspecialidad = idEspecialidad;
    this.#especialidad = especialidad;
    this.#cedulaProfesional = cedulaProfesional;
    this.#agenda = new AgendaMedico({ idDoctor: this.idUsuario, horarioSemanal });
  }

  get idEspecialidad() { return this.#idEspecialidad; }
  get especialidad() { return this.#especialidad; }
  get cedulaProfesional() { return this.#cedulaProfesional; }
  get agenda() { return this.#agenda; }

  toJSON() {
    return {
      ...super.toJSON(),
      idEspecialidad: this.#idEspecialidad,
      especialidad: this.#especialidad,
      cedulaProfesional: this.#cedulaProfesional,
    };
  }

}

module.exports = Doctor;
