'use strict';

class PoliticaCancelacion {
  cumpleAnticipacion(cita, ahora) {
    return cita.fechaHora.getTime() - ahora >= 48 * 60 * 60 * 1000;
  }

  calcularReembolso(cita, contexto) {
    throw new Error('La política debe implementar calcularReembolso');
  }
}

class CancelacionOrdinaria extends PoliticaCancelacion {
  calcularReembolso(cita, { ahora }) {
    if (!this.cumpleAnticipacion(cita, ahora)) {
      throw Object.assign(new Error('La cancelación ordinaria requiere al menos 48 horas de anticipación'), { statusCode: 400 });
    }
    return cita.montoAnticipo;
  }
}

class CancelacionEspecial extends PoliticaCancelacion {
  calcularReembolso(cita, { ahora, canceladaPor }) {
    return canceladaPor === 'DOCTOR' || this.cumpleAnticipacion(cita, ahora)
      ? cita.montoAnticipo
      : 0;
  }
}

module.exports = { CancelacionOrdinaria, CancelacionEspecial };
