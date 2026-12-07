'use strict';

class CitaMedica {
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
    this._idCita = idCita;
    this._idPaciente = idPaciente;
    this._idDoctor = idDoctor;
    this._idRecepcionista = idRecepcionista;
    this._fechaHora = new Date(fechaHora);
    this._duracionMin = Number(duracionMin);
    this.#estado = estado;
    this._canceladaPor = canceladaPor;
    this._motivoCancelacion = motivoCancelacion;
    this._montoAnticipo = parseFloat(montoAnticipo);
    this._montoTotal = parseFloat(montoTotal);
    this._referenciaBancaria = referenciaBancaria;
    this._reembolso = parseFloat(reembolso);
  }

  // Getters
  get idCita() { return this._idCita; }
  get idPaciente() { return this._idPaciente; }
  get idDoctor() { return this._idDoctor; }
  get fechaHora() { return this._fechaHora; }
  get estado() { return this.#estado; }
  get montoAnticipo() { return this._montoAnticipo; }
  get montoTotal() { return this._montoTotal; }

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

  get reembolso() { return this._reembolso; }

  cancelar({ canceladaPor, motivo, ordinaria = false, ahora = Date.now() }) {
    if (!['AGENDADA/PENDIENTE DE PAGO', 'PAGADA'].includes(this.#estado)) {
      throw Object.assign(new Error('Solo se pueden cancelar citas activas'), { statusCode: 409 });
    }
    const cumpleAnticipacion = this._fechaHora.getTime() - ahora >= 48 * 60 * 60 * 1000;
    if (ordinaria && !cumpleAnticipacion) {
      throw Object.assign(new Error('La cancelación ordinaria requiere al menos 48 horas de anticipación'), { statusCode: 400 });
    }
    const reembolso = cumpleAnticipacion || canceladaPor === 'DOCTOR' ? this._montoAnticipo : 0;
    this.#estado = 'CANCELADA';
    this._canceladaPor = canceladaPor;
    this._motivoCancelacion = motivo;
    this._reembolso = parseFloat(reembolso);
  }

  toJSON() {
    return {
      idCita: this._idCita,
      idPaciente: this._idPaciente,
      idDoctor: this._idDoctor,
      idRecepcionista: this._idRecepcionista,
      fechaHora: this._fechaHora.toISOString(),
      duracionMin: this._duracionMin,
      estado: this.#estado,
      canceladaPor: this._canceladaPor,
      motivoCancelacion: this._motivoCancelacion,
      montoAnticipo: this._montoAnticipo,
      montoTotal: this._montoTotal,
      referenciaBancaria: this._referenciaBancaria,
      reembolso: this._reembolso,
    };
  }
}

module.exports = CitaMedica;