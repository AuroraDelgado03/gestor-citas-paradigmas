angular.module('gestorCitasApp').controller('RecepcionistaController', ['$scope', 'CitaService', class RecepcionistaController {
  constructor($scope, CitaService) {
  $scope.mensajeError = '';
  $scope.mensajeExito = '';
  $scope.recepcion = { seccion: 'agenda', modoCancelacion: 'ordinaria' };

  $scope.abrirSeccion = function(seccion) {
    if ($scope.recepcion.seccion === seccion) return;
    $scope.recepcion.seccion = seccion;
    $scope.mensajeError = '';
    $scope.mensajeExito = '';
  };

  $scope.nuevoPaciente = {
    nombre: '',
    correo: '',
    telefono: '',
    password: '',
    curp: ''
  };

  $scope.pagoEnCaja = {};

  $scope.cancelacionEspecial = {
    motivo: '',
    canceladaPor: 'RECEPCIONISTA'
  };

  $scope.nuevaCita = { montoAnticipo: 100, montoTotal: 500 };
  $scope.cancelacion = {};
  let pacientes = [];
  $scope.pacientesFiltrados = [];

  const normalizarTexto = texto => String(texto || '').trim().toLowerCase()
    .normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ');

  $scope.filtrarPacientes = function() {
    const consulta = normalizarTexto($scope.busquedaPaciente);
    const telefono = /^[\d+(). -]+$/.test(consulta) ? consulta.replace(/\D/g, '') : '';
    $scope.pacientesFiltrados = pacientes.filter(paciente =>
      normalizarTexto(paciente.nombre).includes(consulta) ||
      normalizarTexto(paciente.correo).includes(consulta) ||
      (telefono && String(paciente.telefono).replace(/\D/g, '').includes(telefono))
    );
    if (!$scope.pacientesFiltrados.some(paciente => paciente.idUsuario === $scope.nuevaCita.idPaciente)) {
      $scope.nuevaCita.idPaciente = null;
    }
  };

  function cargarPacientes() {
    $scope.cargandoPacientes = true;
    $scope.errorPacientes = '';
    CitaService.consultarCatalogo('pacientes').then(function(res) {
      pacientes = res.data.usuarios;
      $scope.filtrarPacientes();
    }, function() {
      $scope.errorPacientes = 'No se pudo cargar el catálogo de pacientes.';
    }).finally(function() {
      $scope.cargandoPacientes = false;
    });
  }

  cargarPacientes();

  $scope.especialidades = [];
  $scope.doctores = [];
  $scope.bloques = [];

  const zonaClinica = 'America/Mexico_City';
  const formatoHorario = new Intl.DateTimeFormat('es-MX', {
    timeZone: zonaClinica, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const formatoCita = new Intl.DateTimeFormat('es-MX', {
    timeZone: zonaClinica, dateStyle: 'medium', timeStyle: 'short',
  });
  $scope.formatoHora = fecha => formatoHorario.format(new Date(fecha));
  $scope.formatoFechaCita = fecha => formatoCita.format(new Date(fecha));

  let consultaDoctores = 0;
  let consultaHorarios = 0;
  CitaService.consultarEspecialidades().then(function(res) {
    $scope.especialidades = res.data.especialidades;
  }, function() {
    $scope.errorEspecialidades = 'No se pudo cargar el catálogo de especialidades.';
  });

  $scope.cargarDisponibilidad = function() {
    const consulta = ++consultaHorarios;
    const fecha = $scope.fechaConsulta;
    const doctor = $scope.nuevaCita.idDoctor;
    $scope.nuevaCita.fechaHora = null;
    $scope.bloques = [];
    $scope.errorDisponibilidad = '';
    $scope.cargandoDisponibilidad = Boolean(fecha && doctor);
    if (!$scope.cargandoDisponibilidad) return;

    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    const fechaConsulta = [fecha.getFullYear(), mes, dia].join('-');
    CitaService.consultarDisponibilidad(doctor, fechaConsulta).then(function(res) {
      if (consulta === consultaHorarios) $scope.bloques = res.data.bloques;
    }, function() {
      if (consulta === consultaHorarios) $scope.errorDisponibilidad = 'No se pudo consultar la disponibilidad.';
    }).finally(function() {
      if (consulta === consultaHorarios) $scope.cargandoDisponibilidad = false;
    });
  };

  $scope.alCambiarEspecialidad = function() {
    const consulta = ++consultaDoctores;
    const especialidad = $scope.nuevaCita.especialidadId;
    $scope.nuevaCita.idDoctor = null;
    $scope.doctores = [];
    $scope.errorDoctores = '';
    $scope.cargandoDoctores = Boolean(especialidad);
    $scope.cargarDisponibilidad();
    if (!especialidad) return;

    CitaService.consultarDoctores(especialidad).then(function(res) {
      if (consulta === consultaDoctores) $scope.doctores = res.data.doctores;
    }, function() {
      if (consulta === consultaDoctores) $scope.errorDoctores = 'No se pudo cargar el catálogo de doctores.';
    }).finally(function() {
      if (consulta === consultaDoctores) $scope.cargandoDoctores = false;
    });
  };

  function ejecutar(operacion, mensaje, limpiar, alError = () => {}) {
    $scope.mensajeError = '';
    $scope.mensajeExito = '';
    return operacion.then(function(res) {
      $scope.mensajeExito = mensaje(res.data);
      limpiar();
    }, function(err) {
      $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'No se pudo completar la operación';
      alError(err);
    });
  }

  $scope.agendarCita = function() {
    if ($scope.agendando) return;
    const horario = $scope.nuevaCita.fechaHora;
    if (!$scope.bloques.some(bloque => bloque.fechaHora === horario && bloque.estado === 'Libre')) {
      $scope.mensajeError = 'Selecciona un horario libre.';
      $scope.mensajeExito = '';
      return;
    }
    $scope.agendando = true;
    ejecutar(CitaService.agendarCita($scope.nuevaCita), function(data) {
      return 'Cita agendada. Folio ' + data.cita.idCita + '. Anticipo simulado verificado.';
    }, function() {
      $scope.nuevaCita = { montoAnticipo: 100, montoTotal: 500 };
      $scope.fechaConsulta = null;
      $scope.busquedaPaciente = '';
      $scope.filtrarPacientes();
      $scope.alCambiarEspecialidad();
    }, function(err) {
      if (err.status === 409) $scope.cargarDisponibilidad();
    }).finally(function() { $scope.agendando = false; });
  };

  $scope.procesarCancelacion = function() {
    if ($scope.cancelando) return;
    if ($scope.recepcion.modoCancelacion === 'especial' && $scope.usuarioActual?.permisoCancelacionEspecial) {
      $scope.procesarCancelacionEspecial();
      return;
    }
    if (!window.confirm('¿Cancelar la cita ' + $scope.cancelacion.idCita + '?')) return;
    $scope.cancelando = true;
    ejecutar(CitaService.cancelarPorRecepcion($scope.cancelacion.idCita), function(data) {
      return data.mensaje;
    }, function() {
      $scope.cancelacion = {};
    }).finally(function() { $scope.cancelando = false; });
  };

  // Registrar Paciente desde Recepción
  $scope.registrarPaciente = function() {
    $scope.mensajeError = '';
    $scope.mensajeExito = '';

    CitaService.registrarPacienteRecepcion($scope.nuevoPaciente).then(function(res) {
      $scope.mensajeExito = res.data.mensaje + '. ID de paciente: ' + res.data.paciente.idUsuario;
      $scope.nuevoPaciente = {};
      cargarPacientes();
    }, function(err) {
      $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'Error al registrar paciente';
    });
  };

  let consultaPago = 0;
  $scope.limpiarResumenPago = function() {
    ++consultaPago;
    $scope.resumenPago = null;
    $scope.errorResumenPago = '';
    $scope.buscandoCita = false;
    $scope.pagoEnCaja.metodo = null;
    $scope.pagoEnCaja.referenciaBancaria = null;
  };

  $scope.consultarResumenPago = function() {
    if ($scope.buscandoCita || $scope.registrandoPago) return;
    $scope.limpiarResumenPago();
    const consulta = consultaPago;
    $scope.buscandoCita = true;
    CitaService.consultarResumenPago($scope.pagoEnCaja.idCita).then(function(res) {
      if (consulta === consultaPago) $scope.resumenPago = res.data.cita;
    }, function(err) {
      if (consulta === consultaPago) {
        $scope.errorResumenPago = err.data?.mensaje || 'No se pudo consultar la cita.';
      }
    }).finally(function() {
      if (consulta === consultaPago) $scope.buscandoCita = false;
    });
  };

  $scope.procesarPago = function() {
    const { idCita, metodo, referenciaBancaria } = $scope.pagoEnCaja;
    if ($scope.registrandoPago || !$scope.resumenPago?.puedePagar || $scope.resumenPago.idCita !== idCita) return;
    $scope.registrandoPago = true;
    ejecutar(
      CitaService.registrarPago(idCita, metodo, metodo === 'TRANSFERENCIA' ? referenciaBancaria : undefined),
      data => data.mensaje,
      () => {
        $scope.pagoEnCaja = {};
        $scope.limpiarResumenPago();
      }
    ).finally(function() { $scope.registrandoPago = false; });
  };

  $scope.procesarCancelacionEspecial = function() {
    $scope.cancelando = true;
    const { motivo, canceladaPor } = $scope.cancelacionEspecial;
    ejecutar(
      CitaService.cancelarEspecial($scope.cancelacion.idCita, motivo, canceladaPor),
      data => data.mensaje,
      () => {
        $scope.cancelacion = {};
        $scope.cancelacionEspecial = { canceladaPor: 'RECEPCIONISTA' };
      }
    ).finally(function() { $scope.cancelando = false; });
  };
}
  }]);
