'use strict';

class AgendaMedico {
  constructor({ idDoctor, horarioSemanal = [], citasAgendadas = [] }) {
    this._idDoctor = idDoctor;
    this._horarioSemanal = horarioSemanal; // Arreglo de bloques de horario laboral (día, horaInicio, horaFin)
    this._citasAgendadas = citasAgendadas; // Arreglo de citas activas del doctor
  }

  get idDoctor() {
    return this._idDoctor;
  }

  get horarioSemanal() {
    return this._horarioSemanal;
  }

  get citasAgendadas() {
    return this._citasAgendadas;
  }

  /**
   * Método de la entidad según el diseño POO:
   * Marca o remueve la cita cancelada liberando el bloque en la agenda del doctor.
   */
  liberarHorario(idCita) {
    this._citasAgendadas = this._citasAgendadas.filter(cita => cita.idCita !== idCita);
    return true;
  }

  /**
   * Verifica si un horario solicitado cae dentro de la jornada laboral del médico.
   */
  estaEnHorarioLaboral(fechaHora, duracionMin = 30) {
    const timeZone = 'America/Mexico_City';
    const dia = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(fechaHora);
    const diaSemana = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(dia);
    const hora = new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium', timeZone }).format(fechaHora);
    const aSegundos = valor => {
      const [horas, minutos, segundos = 0] = valor.split(':').map(Number);
      return horas * 3600 + minutos * 60 + segundos;
    };
    const inicio = aSegundos(hora);
    return this._horarioSemanal.some(bloque =>
      Number(bloque.dia_semana ?? bloque.diaSemana) === diaSemana &&
      inicio >= aSegundos(bloque.hora_inicio ?? bloque.horaInicio) &&
      inicio + duracionMin * 60 <= aSegundos(bloque.hora_fin ?? bloque.horaFin)
    );
  }

  toJSON() {
    return {
      idDoctor: this._idDoctor,
      horarioSemanal: this._horarioSemanal,
      totalCitasAgendadas: this._citasAgendadas.length,
    };
  }
}

module.exports = AgendaMedico;