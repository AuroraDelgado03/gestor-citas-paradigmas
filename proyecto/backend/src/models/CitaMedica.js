'use strict';

const { CancelacionOrdinaria, CancelacionEspecial } = require('../policies/PoliticaCancelacion');

class CitaMedica {
  #canceladaPor;
  #duracionMin;
  #fechaHora;
  #idCita;
  #idDoctor;
  #idPaciente;
  #idRecepcionista;
  #montoAnticipo;
  #montoTotal;
  #motivoCancelacion;
  #reembolso;
  #referenciaBancaria;

  #estado;

  constructor({
    idCita = null,
    idPaciente,
    idDoctor,
    idRecepcionista = null,
    fechaHora,
    duracionMin = 30,
    estado = 'AGENDADA/PENDIENTE DE PAGO',
    canceladaPor = null,
    motivoCancelacion = null,
    montoAnticipo = 0.0,
    montoTotal = 500.0,
    referenciaBancaria = null,
    reembolso = 0.0,
  }) {
    this.#idCita = idCita;
    this.#idPaciente = idPaciente;
    this.#idDoctor = idDoctor;
    this.#idRecepcionista = idRecepcionista;
    this.#fechaHora = new Date(fechaHora);
    this.#duracionMin = Number(duracionMin);
    this.#estado = estado;
    this.#canceladaPor = canceladaPor;
    this.#motivoCancelacion = motivoCancelacion;
    this.#montoAnticipo = parseFloat(montoAnticipo);
    this.#montoTotal = parseFloat(montoTotal);
    this.#referenciaBancaria = referenciaBancaria;
    this.#reembolso = parseFloat(reembolso);
  }

  // Getters
  get idCita() { return this.#idCita; }
  get idPaciente() { return this.#idPaciente; }
  get idDoctor() { return this.#idDoctor; }
  get fechaHora() { return new Date(this.#fechaHora); }
  get estado() { return this.#estado; }
  get montoAnticipo() { return this.#montoAnticipo; }
  get montoTotal() { return this.#montoTotal; }

  // Métodos de Cambio de Estado
  liquidarPagoRestante() {
    if (this.#estado !== 'AGENDADA/PENDIENTE DE PAGO') {
      const err = new Error('Solo se pueden liquidar citas pendientes de pago');
      err.statusCode = 400;
      throw err;
    }
    this.#estado = 'PAGADA';
  }

  marcarRealizada() {
    if (!['AGENDADA/PENDIENTE DE PAGO', 'PAGADA'].includes(this.#estado)) {
      throw Object.assign(new Error('La cita no está en un estado que permita registrar consulta'), { statusCode: 400 });
    }
    this.#estado = 'REALIZADA';
  }

  get reembolso() { return this.#reembolso; }

  cancelar({ canceladaPor, motivo, ordinaria = false, ahora = Date.now() }) {
    if (!['AGENDADA/PENDIENTE DE PAGO', 'PAGADA'].includes(this.#estado)) {
      throw Object.assign(new Error('Solo se pueden cancelar citas activas'), { statusCode: 409 });
    }
    const politica = ordinaria ? new CancelacionOrdinaria() : new CancelacionEspecial();
    const reembolso = politica.calcularReembolso(this, { ahora, canceladaPor });
    this.#estado = 'CANCELADA';
    this.#canceladaPor = canceladaPor;
    this.#motivoCancelacion = motivo;
    this.#reembolso = parseFloat(reembolso);
  }

  toJSON() {
    return {
      idCita: this.#idCita,
      idPaciente: this.#idPaciente,
      idDoctor: this.#idDoctor,
      idRecepcionista: this.#idRecepcionista,
      fechaHora: this.#fechaHora.toISOString(),
      duracionMin: this.#duracionMin,
      estado: this.#estado,
      canceladaPor: this.#canceladaPor,
      motivoCancelacion: this.#motivoCancelacion,
      montoAnticipo: this.#montoAnticipo,
      montoTotal: this.#montoTotal,
      referenciaBancaria: this.#referenciaBancaria,
      reembolso: this.#reembolso,
    };
  }
}

module.exports = CitaMedica;
