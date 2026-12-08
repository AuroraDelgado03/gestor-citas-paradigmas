'use strict';

const Usuario = require('./Usuario');

class Recepcionista extends Usuario {
  #idEspecialidad;
  #permisoCancelacionEspecial;

  constructor({ idUsuario, nombre, correo, telefono, password, idEspecialidad = null, permisoCancelacionEspecial = false, activo = true }) {
    super({ idUsuario, nombre, correo, telefono, password, rol: 'RECEPCIONISTA', activo });
    this.#idEspecialidad = idEspecialidad;
    this.#permisoCancelacionEspecial = Boolean(permisoCancelacionEspecial);
  }

  get idEspecialidad() { return this.#idEspecialidad; }
  get permisoCancelacionEspecial() { return this.#permisoCancelacionEspecial; }

  toJSON() {
    return {
      ...super.toJSON(),
      idEspecialidad: this.#idEspecialidad,
      permisoCancelacionEspecial: this.#permisoCancelacionEspecial,
    };
  }
}

module.exports = Recepcionista;