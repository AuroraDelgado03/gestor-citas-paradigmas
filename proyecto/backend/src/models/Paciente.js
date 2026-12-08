'use strict';

const Usuario = require('./Usuario');

class Paciente extends Usuario {
  #curp;

  constructor({ idUsuario, nombre, correo, telefono, password, curp, activo = true }) {
    super({ idUsuario, nombre, correo, telefono, password, rol: 'PACIENTE', activo });
    this.#curp = curp ? String(curp).trim().toUpperCase() : '';
  }

  get curp() {
    return this.#curp;
  }

  validarDatos({ exigirPassword = true } = {}) {
    super.validarDatosBasicos({ exigirPassword });
    const curpRegex = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/;
    if (!this.#curp || !curpRegex.test(this.#curp)) {
      throw Usuario.errorValidacion('El CURP ingresado no es válido (debe tener 18 caracteres en formato oficial)');
    }
  }

  toJSON() {
    return {
      ...super.toJSON(),
      curp: this.#curp,
    };
  }
}

module.exports = Paciente;