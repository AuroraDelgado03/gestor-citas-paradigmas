'use strict';

class ConsultaMedica {
  #datos;

  constructor(datos) {
    if (!datos.idCita || !String(datos.motivo || '').trim() || !String(datos.diagnostico || '').trim()) {
      throw Object.assign(new Error('idCita, motivo y diagnóstico son requeridos'), { statusCode: 400 });
    }
    this.#datos = { ...datos };
  }

  toJSON() {
    return { ...this.#datos };
  }
}

module.exports = ConsultaMedica;
