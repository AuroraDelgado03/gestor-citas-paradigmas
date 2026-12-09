'use strict';

const crypto = require('crypto');

class Usuario {
  #activo;
  #correo;
  #idUsuario;
  #nombre;
  #password;
  #rol;
  #telefono;

  constructor({ idUsuario = null, nombre, correo, telefono, password = null, rol, activo = true }) {
    this.#idUsuario = idUsuario;
    this.#nombre = nombre ? String(nombre).trim() : '';
    this.#correo = correo ? String(correo).trim().toLowerCase() : '';
    this.#telefono = telefono ? String(telefono).trim() : '';
    this.#password = password;
    this.#rol = rol;
    this.#activo = Boolean(activo);
  }

  get idUsuario() {
    return this.#idUsuario;
  }

  set idUsuario(id) {
    this.#idUsuario = id;
  }

  get nombre() {
    return this.#nombre;
  }

  get correo() {
    return this.#correo;
  }

  get telefono() {
    return this.#telefono;
  }

  get rol() {
    return this.#rol;
  }

  get activo() {
    return this.#activo;
  }

  static errorValidacion(mensaje) {
    return Object.assign(new Error(mensaje), { statusCode: 400 });
  }

  static hashPassword(plainPassword) {
    if (!plainPassword || String(plainPassword).length < 6) {
      throw Usuario.errorValidacion('La contraseña debe tener al menos 6 caracteres');
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
    return `${salt}:${hash}`;
  }

  static verifyPassword(plainPassword, storedHash) {
    if (!plainPassword || !storedHash || !storedHash.includes(':')) {
      return false;
    }
    const [salt, key] = storedHash.split(':');
    const derived = crypto.scryptSync(String(plainPassword), salt, 64);
    const keyBuf = Buffer.from(key, 'hex');
    if (derived.length !== keyBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, keyBuf);
  }

  validarDatosBasicos({ exigirPassword = true } = {}) {
    if (!this.#nombre) throw Usuario.errorValidacion('El nombre es obligatorio');
    if (!this.#correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.#correo)) {
      throw Usuario.errorValidacion('El correo electrónico no es válido');
    }
    if (!this.#telefono || this.#telefono.length < 8) {
      throw Usuario.errorValidacion('El teléfono debe tener al menos 8 dígitos');
    }
    if (exigirPassword && (!this.#password || String(this.#password).length < 6)) {
      throw Usuario.errorValidacion('La contraseña debe tener al menos 6 caracteres');
    }
  }

  iniciarSesion(correo, password) {
    if (!this.#activo) return false;
    if (!correo || this.#correo !== String(correo).trim().toLowerCase()) {
      return false;
    }
    return Usuario.verifyPassword(password, this.#password);
  }

  cerrarSesion() {
    return true;
  }

  toJSON() {
    return {
      idUsuario: this.#idUsuario,
      nombre: this.#nombre,
      correo: this.#correo,
      telefono: this.#telefono,
      rol: this.#rol,
      activo: this.#activo,
    };
  }
}

module.exports = Usuario;
