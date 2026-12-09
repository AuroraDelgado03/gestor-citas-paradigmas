SET NAMES utf8mb4;
START TRANSACTION;

SET @clave_demo = 'cda76465b4e86221f296ede05b6bd3fb:24b8c9ab4f4aefcf58abf3a15c4da4f6c1d9d7aaebb21d053bc744164bb7ff2d563a9c2008ba2f7a106faef15aac9b910a66b27cd47d02eaabd2d128b26ed821';
INSERT INTO usuarios (nombre, correo, telefono, password_hash, rol) VALUES
  ('Dirección Demo', 'director@example.test', '5500000101', @clave_demo, 'DIRECTOR_GENERAL'),
  ('Administración de Cardiología Demo', 'cardiologia@example.test', '5500000102', @clave_demo, 'ADMIN_AREA'),
  ('Dra. Elena Ruiz Demo', 'doctora@example.test', '5500000103', @clave_demo, 'DOCTOR'),
  ('Recepción Demo', 'recepcion@example.test', '5500000104', @clave_demo, 'RECEPCIONISTA'),
  ('Ana García Demo', 'paciente@example.test', '5500000105', @clave_demo, 'PACIENTE'),
  ('Luis Torres Demo', 'paciente2@example.test', '5500000106', @clave_demo, 'PACIENTE')
ON DUPLICATE KEY UPDATE id_usuario = usuarios.id_usuario;

SET @area = (SELECT id_especialidad FROM especialidades WHERE nombre = 'Cardiología');
SET @admin = (SELECT id_usuario FROM usuarios WHERE correo = 'cardiologia@example.test' AND password_hash = @clave_demo);
SET @doctor = (SELECT id_usuario FROM usuarios WHERE correo = 'doctora@example.test' AND password_hash = @clave_demo);
SET @recepcion = (SELECT id_usuario FROM usuarios WHERE correo = 'recepcion@example.test' AND password_hash = @clave_demo);
SET @paciente = (SELECT id_usuario FROM usuarios WHERE correo = 'paciente@example.test' AND password_hash = @clave_demo);
SET @paciente2 = (SELECT id_usuario FROM usuarios WHERE correo = 'paciente2@example.test' AND password_hash = @clave_demo);

INSERT INTO administradores_area (id_usuario, id_especialidad)
SELECT @admin, @area WHERE @admin IS NOT NULL AND @area IS NOT NULL
ON DUPLICATE KEY UPDATE id_usuario = administradores_area.id_usuario;

INSERT INTO doctores (id_usuario, id_especialidad)
SELECT @doctor, @area WHERE @doctor IS NOT NULL AND @area IS NOT NULL
ON DUPLICATE KEY UPDATE id_usuario = doctores.id_usuario;

INSERT INTO recepcionistas (id_usuario, id_especialidad, permiso_cancelacion_especial)
SELECT @recepcion, @area, 1 WHERE @recepcion IS NOT NULL AND @area IS NOT NULL
ON DUPLICATE KEY UPDATE id_usuario = recepcionistas.id_usuario;

INSERT INTO pacientes (id_usuario, curp)
SELECT @paciente, 'GADE000101MDFXXX01' WHERE @paciente IS NOT NULL
UNION ALL
SELECT @paciente2, 'TODE990202HDFXXX02' WHERE @paciente2 IS NOT NULL
ON DUPLICATE KEY UPDATE id_usuario = pacientes.id_usuario;

INSERT INTO horarios_doctor (id_doctor, dia_semana, hora_inicio, hora_fin)
SELECT d.id_usuario, dias.numero, '09:00:00', '17:00:00'
FROM doctores d
CROSS JOIN (SELECT 1 AS numero UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) dias
WHERE d.id_usuario = @doctor AND NOT EXISTS (
  SELECT 1 FROM horarios_doctor h WHERE h.id_doctor = d.id_usuario AND h.dia_semana = dias.numero
);

-- Próximo lunes con más de 48 horas de margen. La base guarda la hora de la cita en UTC.
SET @lunes = DATE_ADD(UTC_DATE(), INTERVAL (7 - WEEKDAY(UTC_DATE()) + IF(WEEKDAY(UTC_DATE()) >= 5, 7, 0)) DAY);
INSERT INTO citas_medicas
  (id_paciente, id_doctor, id_recepcionista, fecha_hora, estado, monto_anticipo, monto_total,
   referencia_bancaria, cancelada_por, motivo_cancelacion, reembolso)
SELECT p.id_usuario, d.id_usuario, r.id_usuario, muestra.fecha, muestra.estado, 100, 500,
       muestra.referencia, muestra.cancelada_por, muestra.motivo, muestra.reembolso
FROM (
  SELECT @paciente AS paciente, TIMESTAMP(@lunes, '15:00:00') AS fecha,
         'AGENDADA/PENDIENTE DE PAGO' AS estado, 'DEMO-MVP-01' AS referencia,
         NULL AS cancelada_por, NULL AS motivo, 0 AS reembolso
  UNION ALL SELECT @paciente2, TIMESTAMP(@lunes, '15:30:00'), 'PAGADA', 'DEMO-MVP-02', NULL, NULL, 0
  UNION ALL SELECT @paciente, TIMESTAMP(DATE_SUB(@lunes, INTERVAL 14 DAY), '16:00:00'),
    'REALIZADA', 'DEMO-MVP-03', NULL, NULL, 0
  UNION ALL SELECT @paciente, TIMESTAMP(@lunes, '16:30:00'), 'CANCELADA', 'DEMO-MVP-04',
    'RECEPCIONISTA', 'Cancelación de demostración', 100
) muestra
JOIN pacientes p ON p.id_usuario = muestra.paciente
JOIN doctores d ON d.id_usuario = @doctor
JOIN recepcionistas r ON r.id_usuario = @recepcion
WHERE NOT EXISTS (
  SELECT 1 FROM citas_medicas c WHERE c.id_doctor = d.id_usuario AND
    (c.referencia_bancaria = muestra.referencia OR
     (c.estado <> 'CANCELADA' AND c.fecha_hora < DATE_ADD(muestra.fecha, INTERVAL 30 MINUTE)
      AND DATE_ADD(c.fecha_hora, INTERVAL c.duracion_min MINUTE) > muestra.fecha))
);

INSERT INTO consultas_medicas
  (id_cita, motivo, diagnostico, observaciones, receta_medicamentos, receta_dosis, receta_indicaciones)
SELECT c.id_cita, 'Consulta de seguimiento ficticia', 'Registro de demostración',
       'Datos ficticios para probar el expediente', 'Medicamento ficticio', 'Dosis de ejemplo', 'Indicaciones de ejemplo'
FROM citas_medicas c
WHERE c.id_doctor = @doctor AND c.referencia_bancaria = 'DEMO-MVP-03' AND c.estado = 'REALIZADA'
  AND NOT EXISTS (SELECT 1 FROM consultas_medicas cm WHERE cm.id_cita = c.id_cita);

COMMIT;
