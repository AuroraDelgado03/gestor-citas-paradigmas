'use strict';

const Database = require('../config/database');
const AgendaMedico = require('../models/AgendaMedico');

class AgendaService {
  constructor() {
    this.obtenerAgendaDoctor = this.obtenerAgendaDoctor.bind(this);
    this.consultarDisponibilidad = this.consultarDisponibilidad.bind(this);
  }

  // Obtiene la agenda completa de un doctor: sus horarios laborales y sus citas activas.
  async obtenerAgendaDoctor(idDoctor) {
    // 1. Consultar horario semanal de trabajo del doctor
    const horarios = await Database.query(
      `SELECT id_horario, dia_semana, hora_inicio, hora_fin 
       FROM horarios_doctor 
       WHERE id_doctor = ? 
       ORDER BY dia_semana, hora_inicio`,
      [idDoctor]
    );

    // 2. Consultar citas activas (no canceladas) del doctor
    const citas = await Database.query(
      `SELECT id_cita, fecha_hora, duracion_min, estado 
       FROM citas_medicas 
       WHERE id_doctor = ? AND estado <> 'CANCELADA' 
       ORDER BY fecha_hora ASC`,
      [idDoctor]
    );

    return new AgendaMedico({
      idDoctor: parseInt(idDoctor, 10),
      horarioSemanal: horarios,
      citasAgendadas: citas
    });
  }

  // Consulta los bloques disponibles de un doctor para una fecha determinada.
  async consultarDisponibilidad(idDoctor, fechaStr) {
    const mediodia = new Date(`${fechaStr}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaStr) || !Number.isFinite(+mediodia) ||
        mediodia.toISOString().slice(0, 10) !== fechaStr) {
      throw Object.assign(new Error('Indica una fecha válida'), { statusCode: 400 });
    }

    const zona = new Intl.DateTimeFormat('en', {
      timeZone: 'America/Mexico_City', timeZoneName: 'longOffset',
    }).formatToParts(mediodia).find(parte => parte.type === 'timeZoneName').value;
    const inicioDia = new Date(`${fechaStr}T00:00:00${zona.slice(3)}`);
    const finDia = new Date(+inicioDia + 86400000);
    const horarios = await Database.query(
      'SELECT hora_inicio, hora_fin FROM horarios_doctor WHERE id_doctor = ? AND dia_semana = ? ORDER BY hora_inicio',
      [idDoctor, mediodia.getUTCDay()]
    );
    const ocupadas = await Database.query(
      `SELECT fecha_hora, duracion_min FROM citas_medicas
       WHERE id_doctor = ? AND estado <> 'CANCELADA' AND fecha_hora < ?
         AND DATE_ADD(fecha_hora, INTERVAL duracion_min MINUTE) > ?`,
      [idDoctor, finDia, inicioDia]
    );

    const aMilisegundos = hora => {
      const [h, m, s] = hora.split(':').map(Number);
      return (h * 3600 + m * 60 + s) * 1000;
    };
    const duracion = 30 * 60000;
    const corte = Date.now() + 48 * 3600000;
    const bloques = new Map();
    for (const horario of horarios) {
      const fin = +inicioDia + aMilisegundos(horario.hora_fin);
      for (let inicio = +inicioDia + aMilisegundos(horario.hora_inicio); inicio + duracion <= fin; inicio += duracion) {
        const ocupado = ocupadas.some(cita =>
          +new Date(cita.fecha_hora) < inicio + duracion &&
          +new Date(cita.fecha_hora) + cita.duracion_min * 60000 > inicio
        );
        bloques.set(inicio, {
          fechaHora: new Date(inicio).toISOString(),
          estado: ocupado ? 'Ocupado' : inicio < corte ? 'Fuera del plazo' : 'Libre',
        });
      }
    }
    return [...bloques.keys()].sort((a, b) => a - b).map(inicio => bloques.get(inicio));
  }
}

module.exports = new AgendaService();