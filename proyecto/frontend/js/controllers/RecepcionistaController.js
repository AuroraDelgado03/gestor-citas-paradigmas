angular.module('gestorCitasApp').controller('RecepcionistaController', ['$scope', 'CitaService', function($scope, CitaService) {
  $scope.mensajeError = '';
  $scope.mensajeExito = '';

  $scope.nuevoPaciente = {
    nombre: '',
    correo: '',
    telefono: '',
    password: '',
    curp: ''
  };

  $scope.pagoEnCaja = {
    idCita: ''
  };

  $scope.cancelacionEspecial = {
    idCita: '',
    motivo: '',
    canceladaPor: 'RECEPCIONISTA'
  };

  $scope.nuevaCita = { montoAnticipo: 100, montoTotal: 500 };
  $scope.cancelacion = {};
  $scope.pacientes = [];

  function cargarCatalogo(rol) {
    CitaService.consultarCatalogo(rol).then(function(res) {
      $scope[rol] = res.data.usuarios;
    }).catch(function() {
      $scope.mensajeError = 'No se pudo cargar el catálogo de ' + rol + '.';
    });
  }

  cargarCatalogo('pacientes');

  $scope.doctores = [];
  $scope.horariosDoctor = [];
  $scope.avisoFecha = null;
  $scope.dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  function calcularFechaMinima() {
    const minDate = new Date(Date.now() + 48 * 60 * 60 * 1000 + 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return (
      minDate.getFullYear() + '-' +
      pad(minDate.getMonth() + 1) + '-' +
      pad(minDate.getDate()) + 'T' +
      pad(minDate.getHours()) + ':' +
      pad(minDate.getMinutes())
    );
  }

  function aMinutos(horaStr) {
    const [h, m] = String(horaStr || '0:0').split(':').map(Number);
    return h * 60 + m;
  }

  function validarFechaLocal(fecha, horarios) {
    if (!fecha) return null;
    const fechaCita = fecha instanceof Date ? fecha : new Date(fecha);
    if (!Number.isFinite(fechaCita.getTime())) {
      return { ok: false, texto: 'Indica una fecha y hora válidas' };
    }
    if (fechaCita.getTime() - Date.now() < 48 * 60 * 60 * 1000) {
      return { ok: false, texto: 'La cita requiere al menos 48 horas de anticipación' };
    }
    if (horarios && horarios.length > 0) {
      const diaSemana = fechaCita.getDay();
      const inicioMin = fechaCita.getHours() * 60 + fechaCita.getMinutes();
      const dentroHorario = horarios.some(
        (h) => Number(h.dia_semana) === diaSemana && inicioMin >= aMinutos(h.hora_inicio) && inicioMin + 30 <= aMinutos(h.hora_fin)
      );
      if (!dentroHorario) {
        return { ok: false, texto: 'El horario elegido está fuera de la jornada laboral del doctor' };
      }
      return { ok: true, texto: 'Horario válido dentro de la jornada laboral del doctor' };
    }
    return null;
  }

  $scope.fechaMinima = calcularFechaMinima();

  $scope.verificarFecha = function() {
    $scope.fechaMinima = calcularFechaMinima();
    $scope.avisoFecha = validarFechaLocal($scope.nuevaCita.fechaHora, $scope.horariosDoctor);
  };

  CitaService.consultarDoctores().then(function(res) {
    $scope.doctores = res.data.doctores;
  }, function() {
    $scope.mensajeError = 'No se pudo cargar el catálogo de doctores';
  });

  $scope.consultarHorario = function() {
    const idDoctor = $scope.nuevaCita.idDoctor;
    $scope.horariosDoctor = [];
    $scope.avisoFecha = null;
    if (!idDoctor) return;
    CitaService.consultarHorariosDoctor(idDoctor).then(function(res) {
      if ($scope.nuevaCita.idDoctor === idDoctor) {
        $scope.horariosDoctor = res.data.horarios;
        $scope.verificarFecha();
      }
    }, function() {
      if ($scope.nuevaCita.idDoctor === idDoctor) $scope.mensajeError = 'No se pudo cargar el horario';
    });
  };

  function ejecutar(operacion, mensaje, limpiar) {
    $scope.mensajeError = '';
    $scope.mensajeExito = '';
    return operacion.then(function(res) {
      $scope.mensajeExito = mensaje(res.data);
      limpiar();
    }, function(err) {
      $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'No se pudo completar la operación';
    });
  }

  $scope.agendarCita = function() {
    if ($scope.agendando) return;
    $scope.verificarFecha();
    if ($scope.avisoFecha && !$scope.avisoFecha.ok) {
      $scope.mensajeError = $scope.avisoFecha.texto;
      $scope.mensajeExito = '';
      return;
    }
    $scope.agendando = true;
    ejecutar(CitaService.agendarCita($scope.nuevaCita), function(data) {
      return 'Cita agendada. Folio ' + data.cita.idCita + '.';
    }, function() {
      $scope.nuevaCita = { montoAnticipo: 100, montoTotal: 500 };
      $scope.horariosDoctor = [];
      $scope.avisoFecha = null;
    }).finally(function() { $scope.agendando = false; });
  };

  $scope.cancelarCita = function() {
    if ($scope.cancelando || !window.confirm('¿Cancelar la cita ' + $scope.cancelacion.idCita + '?')) return;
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
      cargarCatalogo('pacientes');
    }, function(err) {
      $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'Error al registrar paciente';
    });
  };

  // Procesar pago restante en efectivo ($390 restantes)
  $scope.procesarPago = function() {
    $scope.mensajeError = '';
    $scope.mensajeExito = '';

    CitaService.registrarPago($scope.pagoEnCaja.idCita).then(function(res) {
      $scope.mensajeExito = res.data.mensaje;
      $scope.pagoEnCaja.idCita = '';
    }, function(err) {
      $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'Error al registrar el pago';
    });
  };

  // Procesar Cancelación Especial
  $scope.procesarCancelacionEspecial = function() {
    $scope.mensajeError = '';
    $scope.mensajeExito = '';

    CitaService.cancelarEspecial(
      $scope.cancelacionEspecial.idCita,
      $scope.cancelacionEspecial.motivo,
      $scope.cancelacionEspecial.canceladaPor
    ).then(function(res) {
      $scope.mensajeExito = res.data.mensaje;
      $scope.cancelacionEspecial = { canceladaPor: 'RECEPCIONISTA' };
    }, function(err) {
      $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'Error al realizar cancelación especial';
    });
  };
}]);