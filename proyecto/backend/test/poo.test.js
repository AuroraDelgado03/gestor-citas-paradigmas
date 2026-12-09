'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const Usuario = require('../src/models/Usuario');
const AdministradorArea = require('../src/models/AdministradorArea');
const AgendaMedico = require('../src/models/AgendaMedico');
const CitaMedica = require('../src/models/CitaMedica');
const ConsultaMedica = require('../src/models/ConsultaMedica');

test('Los registros administrativos crean objetos del rol concreto', () => {
  const admin = new AdministradorArea({ idEspecialidad: 2 });
  const datos = { nombre: 'Prueba', correo: 'prueba@example.test', telefono: '5500000000', password: 'demo123', curp: 'PRUE000101HDFXXX01' };
  for (const [metodo, clase, rol] of [
    ['registrarDoctor', 'Doctor', 'DOCTOR'],
    ['registrarRecepcionista', 'Recepcionista', 'RECEPCIONISTA'],
    ['registrarPaciente', 'Paciente', 'PACIENTE'],
  ]) {
    const persona = admin[metodo](datos).usuario;
    assert.ok(persona instanceof Usuario);
    assert.ok(persona instanceof require('../src/models/' + clase));
    assert.equal(persona.toJSON().rol, rol);
    assert.equal(persona.toJSON().password, undefined);
  }
});

test('Las políticas ordinaria y especial conservan plazo, reembolso y estados', () => {
  const crear = horas => new CitaMedica({ fechaHora: horas * 3600000, montoAnticipo: 100 });
  assert.throws(() => crear(47).cancelar({ ordinaria: true, ahora: 0 }), { statusCode: 400 });
  for (const [horas, ordinaria, canceladaPor, esperado] of [
    [48, true, 'PACIENTE', 100], [24, false, 'RECEPCIONISTA', 0], [24, false, 'DOCTOR', 100],
  ]) {
    const cita = crear(horas);
    cita.cancelar({ ordinaria, canceladaPor, ahora: 0 });
    assert.equal(cita.reembolso, esperado);
    assert.equal(cita.estado, 'CANCELADA');
    assert.throws(() => cita.liquidarPagoRestante(), { statusCode: 400 });
    assert.throws(() => cita.marcarRealizada(), { statusCode: 400 });
  }
});

test('Los datos privados de usuario y consulta se entregan mediante sus métodos', () => {
  const usuario = new Usuario({ nombre: 'Ana', correo: 'ana@example.test', rol: 'PACIENTE' });
  usuario._rol = 'DIRECTOR_GENERAL';
  assert.equal(usuario.rol, 'PACIENTE');
  const consulta = new ConsultaMedica({ idCita: 1, motivo: 'Prueba', diagnostico: 'Prueba' });
  const copia = consulta.toJSON();
  copia.diagnostico = 'Modificado';
  assert.equal(consulta.toJSON().diagnostico, 'Prueba');
  assert.throws(() => new ConsultaMedica({ idCita: 1 }), { statusCode: 400 });
});

test('La agenda y la cita protegen sus datos mutables', () => {
  const fecha = new Date('2026-12-07T15:00:00Z');
  const horario = { dia_semana: 1, hora_inicio: '09:00:00', hora_fin: '17:00:00' };
  const agenda = new AgendaMedico({
    idDoctor: 1, horarioSemanal: [horario], citasAgendadas: [{ id_cita: 2, fecha_hora: fecha }],
  });
  const cita = new CitaMedica({ fechaHora: fecha });

  horario.hora_inicio = '10:00:00';
  fecha.setUTCHours(16);
  agenda.toJSON().horarioSemanal.length = 0;
  agenda.citasAgendadas[0].fecha_hora.setUTCHours(17);
  cita.fechaHora.setUTCHours(18);

  assert.ok(agenda.estaEnHorarioLaboral(cita.fechaHora));
  assert.equal(agenda.citasAgendadas[0].fecha_hora.getUTCHours(), 15);
  assert.equal(cita.fechaHora.getUTCHours(), 15);
  agenda.liberarHorario(2);
  assert.equal(agenda.toJSON().totalCitasAgendadas, 0);
});

test('Angular puede construir los servicios y controladores y conservar el cierre de consulta', async () => {
  const registros = new Map();
  const modulo = {
    service: (nombre, valor) => { registros.set(nombre, valor); return modulo; },
    controller: (nombre, valor) => { registros.set(nombre, valor); return modulo; },
    directive: () => modulo,
  };
  const raiz = path.resolve(__dirname, '../../frontend/js');
  for (const carpeta of ['services', 'controllers']) {
    for (const archivo of fs.readdirSync(path.join(raiz, carpeta))) {
      vm.runInNewContext(fs.readFileSync(path.join(raiz, carpeta, archivo), 'utf8'), {
        angular: { module: () => modulo }, localStorage: { getItem: () => null },
        Intl, Date, console,
      });
    }
  }
  const respuesta = { data: { paciente: {}, citas: [], usuarios: [], doctores: [], especialidades: [], admins: [] } };
  const servicio = new Proxy({}, { get: (_, clave) =>
    clave === 'getUsuario' ? () => ({ nombre: 'Demo', rol: 'DOCTOR' }) : () => Promise.resolve(respuesta)
  });
  const http = { get: () => Promise.resolve(respuesta), post: () => Promise.resolve(respuesta), put: () => Promise.resolve(respuesta) };
  const scope = () => ({ $on() {} });
  const location = { path: () => '/login', replace() { return this; } };
  for (const [nombre, definicion] of registros) {
    const instancia = new (definicion.at(-1))(...definicion.slice(0, -1).map(dep => ({
      $scope: scope(), $http: http, $location: location, $rootScope: { $broadcast() {} }, API_URL: 'http://localhost:3000/api',
    }[dep] || servicio)));
    assert.equal(instancia.constructor.name, nombre);
  }
  const doctorScope = scope();
  const doctor = registros.get('DoctorController').at(-1);
  new doctor(doctorScope, servicio, { obtenerCitasPendientes: () => Promise.resolve([]), obtenerExpediente: () => Promise.resolve([]) });
  doctorScope.atenderCita({ idCita: 1, idPaciente: 2 });
  doctorScope.cerrarConsulta();
  assert.equal(doctorScope.citaSeleccionada, null);
  await new Promise(resolve => setImmediate(resolve));
});

test('Los callbacks de autenticación conservan la instancia y el perfil concreto', async () => {
  const ruta = require.resolve('../src/config/database');
  const original = require.cache[ruta];
  const hash = Usuario.hashPassword('demo123');
  const row = {
    id_usuario: 12, nombre: 'Doctor Demo', correo: 'doctor@example.test',
    telefono: '5500000000', password_hash: hash, rol: 'DOCTOR', activo: 1,
    doctor_id_especialidad: 2, doctor_especialidad: 'Cardiología',
  };
  require.cache[ruta] = {
    id: ruta, filename: ruta, loaded: true,
    exports: { query: async sql => sql.includes('SELECT') ? [row] : { affectedRows: 1 } },
  };
  try {
    const auth = require('../src/services/AuthService');
    const { iniciarSesion, requerirAuth, requerirRol } = auth;
    const sesion = await iniciarSesion(row.correo, 'demo123');
    assert.equal(sesion.usuario.rol, 'DOCTOR');
    assert.equal(sesion.usuario.especialidad, 'Cardiología');
    assert.equal(sesion.usuario.password_hash, undefined);
    await new Promise((resolve, reject) => {
      const req = { headers: { authorization: 'Bearer ' + sesion.token } };
      requerirAuth(req, { status() { throw new Error('Sesión rechazada'); } }, error => {
        if (error) return reject(error);
        assert.equal(req.usuario.idUsuario, 12);
        requerirRol('DOCTOR')(req, {}, resolve);
      });
    });
  } finally {
    delete require.cache[require.resolve('../src/services/AuthService')];
    if (original) require.cache[ruta] = original;
    else delete require.cache[ruta];
  }
});
