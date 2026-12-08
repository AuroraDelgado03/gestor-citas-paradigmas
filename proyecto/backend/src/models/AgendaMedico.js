'use strict';

class AgendaMedico {
  #citasAgendadas;
  #horarioSemanal;
  #idDoctor;

  constructor({ idDoctor, horarioSemanal = [], citasAgendadas = [] }) {
    this.#idDoctor = idDoctor;
    this.#horarioSemanal = structuredClone(horarioSemanal);
    this.#citasAgendadas = structuredClone(citasAgendadas);
  }

  get idDoctor() {
    return this.#idDoctor;
  }

  get horarioSemanal() {
    return structuredClone(this.#horarioSemanal);
  }

  get citasAgendadas() {
    return structuredClone(this.#citasAgendadas);
  }

  // Método de la entidad según el diseño POO:
  liberarHorario(idCita) {
    this.#citasAgendadas = this.#citasAgendadas.filter(cita => (cita.idCita ?? cita.id_cita) !== idCita);
    return true;
  }

  // Verifica si un horario solicitado cae dentro de la jornada laboral del médico.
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
    return this.#horarioSemanal.some(bloque =>
      Number(bloque.dia_semana ?? bloque.diaSemana) === diaSemana &&
      inicio >= aSegundos(bloque.hora_inicio ?? bloque.horaInicio) &&
      inicio + duracionMin * 60 <= aSegundos(bloque.hora_fin ?? bloque.horaFin)
    );
  }

  toJSON() {
    return {
      idDoctor: this.#idDoctor,
      horarioSemanal: this.horarioSemanal,
      totalCitasAgendadas: this.#citasAgendadas.length,
    };
  }
}

module.exports = AgendaMedico;
