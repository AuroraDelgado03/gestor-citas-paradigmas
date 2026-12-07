'use strict';

const CitaMedica = require('./CitaMedica');
const Database = require('../config/database');
const pool = Database.getPool();

class ConsultaMedica {
  /**
   * Registra una nueva consulta médica y marca la cita como REALIZADA.
   * @param {object} datos
   * @param {number} datos.idCita
   * @param {number} datos.idDoctor  - Para validar pertenencia
   * @param {string} datos.motivo
   * @param {string} datos.diagnostico
   * @param {string} [datos.observaciones]
   * @param {string} [datos.recetaMedicamentos]
   * @param {string} [datos.recetaDosis]
   * @param {string} [datos.recetaIndicaciones]
   * @returns {Promise<number>} idConsulta generado
   */
  static async crear(datos) {
    const { idCita, idDoctor, motivo, diagnostico, observaciones, recetaMedicamentos, recetaDosis, recetaIndicaciones } = datos;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [[fila]] = await conn.execute(
        'SELECT estado FROM citas_medicas WHERE id_cita = ? AND id_doctor = ? FOR UPDATE',
        [idCita, idDoctor]
      );
      if (!fila) {
        throw Object.assign(new Error('Cita no encontrada o no pertenece a este doctor'), { statusCode: 404 });
      }

      const cita = new CitaMedica({ estado: fila.estado });
      cita.marcarRealizada();

      const [resultado] = await conn.execute(
        `INSERT INTO consultas_medicas
           (id_cita, motivo, diagnostico, observaciones,
            receta_medicamentos, receta_dosis, receta_indicaciones)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [idCita, motivo, diagnostico, observaciones || null,
         recetaMedicamentos || null, recetaDosis || null, recetaIndicaciones || null]
      );

      await conn.execute(
        `UPDATE citas_medicas SET estado = ? WHERE id_cita = ?`,
        [cita.estado, idCita]
      );

      await conn.commit();
      return resultado.insertId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  /**
   * Obtiene una consulta por su ID.
   * @param {number} idConsulta
   * @returns {Promise<object|null>}
   */
  static async obtenerPorId(idConsulta) {
    const [[row]] = await pool.execute(
      `SELECT
         cm.*,
         c.fecha_hora   AS fechaCita,
         c.id_paciente  AS idPaciente,
         c.id_doctor    AS idDoctor
       FROM consultas_medicas cm
       JOIN citas_medicas c ON c.id_cita = cm.id_cita
       WHERE cm.id_consulta = ?`,
      [idConsulta]
    );
    return row || null;
  }
}

module.exports = ConsultaMedica;
