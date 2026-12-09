'use strict';

angular.module('gestorCitasApp').controller('PacienteController', [
  '$scope',
  'CitaService',
  class PacienteController {
    constructor($scope, CitaService) {
      $scope.perfil = null;
      $scope.errorPerfil = '';
      $scope.cargandoPerfil = false;

      $scope.cargarPerfil = function () {
        if ($scope.cargandoPerfil) return;
        $scope.errorPerfil = '';
        $scope.cargandoPerfil = true;
        CitaService.obtenerPerfilPaciente().then(function (res) {
          $scope.perfil = res.data.paciente;
        }, function () {
          $scope.errorPerfil = 'No se pudieron cargar tus datos personales.';
        }).finally(function () {
          $scope.cargandoPerfil = false;
        });
      };

      $scope.misCitas = [];
      $scope.doctores = [];
      $scope.mensajeError = '';
      $scope.mensajeExito = '';
      $scope.agendando = false;

      let consultaDisponibilidad = 0;
      $scope.bloques = [];

      $scope.cargarDisponibilidad = function () {
        const consulta = ++consultaDisponibilidad;
        const fecha = $scope.fechaConsulta;
        const doctor = $scope.nuevaCita.idDoctor;
        $scope.nuevaCita.fechaHora = '';
        $scope.bloques = [];
        $scope.cargandoDisponibilidad = Boolean(fecha && doctor);
        $scope.errorDisponibilidad = '';
        if (!$scope.cargandoDisponibilidad) return;

        const mes = String(fecha.getMonth() + 1).padStart(2, '0');
        const dia = String(fecha.getDate()).padStart(2, '0');
        CitaService.consultarDisponibilidad(doctor, `${fecha.getFullYear()}-${mes}-${dia}`)
          .then(function (res) {
            if (consulta === consultaDisponibilidad) $scope.bloques = res.data.bloques;
          }, function () {
            if (consulta === consultaDisponibilidad) $scope.errorDisponibilidad = 'No se pudo consultar la disponibilidad.';
          })
          .finally(function () {
            if (consulta === consultaDisponibilidad) $scope.cargandoDisponibilidad = false;
          });
      };

      function crearCitaVacia() {
        return {
          especialidadId: '',
          idDoctor: '',
          fechaHora: '',
          referenciaBancaria: '',
          montoAnticipo: 100, // 20% por defecto sobre $500
          montoTotal: 500,
        };
      }

      $scope.nuevaCita = crearCitaVacia();

      $scope.formatoHora = function (fechaHora) {
        return new Intl.DateTimeFormat('es-MX', {
          timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        }).format(new Date(fechaHora));
      };

      $scope.saldoRestante = function () {
        const total = Number($scope.nuevaCita.montoTotal || 500);
        const anticipo = Number($scope.nuevaCita.montoAnticipo || 0);
        return Math.max(0, total - anticipo);
      };

      // Cargar las citas del paciente al iniciar la pantalla
      $scope.cargarMisCitas = function () {
        CitaService.obtenerMisCitasPaciente().then(
          function (res) {
            $scope.misCitas = res.data.citas || [];
          },
          function (err) {
            $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'Error al cargar las citas';
          }
        );
      };

      // Al cambiar la especialidad, cargar doctores
      $scope.alCambiarEspecialidad = function () {
        $scope.doctores = [];
        $scope.nuevaCita.idDoctor = '';
        $scope.cargarDisponibilidad();
        if (!$scope.nuevaCita.especialidadId) return;
        CitaService.consultarDoctores($scope.nuevaCita.especialidadId).then(
          function (res) {
            $scope.doctores = res.data.doctores || [];
          },
          function (err) {
            $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'Error al cargar doctores';
          }
        );
      };

      // Agendar cita con validaciones en cliente y servidor
      $scope.agendarCita = function () {
        if ($scope.agendando) return;
        $scope.mensajeError = '';
        $scope.mensajeExito = '';
        if (!$scope.bloques.some(bloque => bloque.fechaHora === $scope.nuevaCita.fechaHora && bloque.estado === 'Libre')) {
          $scope.mensajeError = 'Selecciona un horario libre.';
          return;
        }
        $scope.agendando = true;

        CitaService.agendarCita($scope.nuevaCita)
          .then(
            function (res) {
              $scope.mensajeExito = res.data.mensaje;
              $scope.cargarMisCitas();
              $scope.nuevaCita = crearCitaVacia();
              $scope.fechaConsulta = null;
              $scope.cargarDisponibilidad();
              $scope.doctores = [];
            },
            function (err) {
              $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'No se pudo agendar la cita';
              if (err.status === 409) $scope.cargarDisponibilidad();
            }
          )
          .finally(function () {
            $scope.agendando = false;
          });
      };

      // Cancelar cita por parte del paciente (Regla de >= 48h)
      $scope.cancelarCita = function (idCita) {
        if (!confirm('¿Seguro que deseas cancelar esta cita?')) return;
        $scope.mensajeError = '';
        $scope.mensajeExito = '';

        CitaService.cancelarPorPaciente(idCita).then(
          function (res) {
            $scope.mensajeExito = res.data.mensaje;
            $scope.cargarMisCitas();
            $scope.cargarDisponibilidad();
          },
          function (err) {
            $scope.mensajeError = (err.data && (err.data.error || err.data.mensaje)) || 'Error al cancelar la cita';
          }
        );
      };

      $scope.cargarPerfil();
      $scope.cargarMisCitas();
    }
  },
]);
