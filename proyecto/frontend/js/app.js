'use strict';

angular
  .module('gestorCitasApp', ['ngRoute'])
  .constant('API_URL', 'http://localhost:3000/api')
  .factory('sesionExpiradaInterceptor', [
    '$injector',
    '$location',
    '$q',
    'API_URL',
    function ($injector, $location, $q, API_URL) {
      return {
        responseError: function (error) {
          const solicitud = error.config;
          if (error.status === 401 && solicitud && solicitud.url.startsWith(API_URL + '/')) {
            const encabezados = solicitud.headers || {};
            const autorizacion = encabezados.Authorization || encabezados.authorization;
            if (autorizacion) {
              const auth = $injector.get('AuthService');
              const tokenActual = auth.getToken();
              if (tokenActual && autorizacion === 'Bearer ' + tokenActual) {
                auth.limpiarSesion();
                $location.path('/login').search({}).replace();
              }
            }
          }
          return $q.reject(error);
        },
      };
    },
  ])
  .config([
    '$routeProvider',
    '$httpProvider',
    function ($routeProvider, $httpProvider) {
      $httpProvider.interceptors.push('sesionExpiradaInterceptor');
      $routeProvider
        .when('/director', {
          templateUrl: 'public/views/director.html',
          controller: 'DirectorController',
          roles: ['DIRECTOR_GENERAL'],
        })
        .when('/admin-area', {
          templateUrl: 'public/views/admin-area.html',
          controller: 'AdminAreaController',
          roles: ['ADMIN_AREA'],
        })
        .when('/doctor', {
          templateUrl: 'public/views/doctor.html?v=3',
          controller: 'DoctorController',
          roles: ['DOCTOR'],
        })
        .when('/recepcionista', {
          templateUrl: 'public/views/recepcionista.html?v=9',
          controller: 'RecepcionistaController',
          roles: ['RECEPCIONISTA'],
        })
        .when('/paciente', {
          templateUrl: 'public/views/paciente.html?v=21',
          controller: 'PacienteController',
          roles: ['PACIENTE'],
        })
        .when('/:modo', {
          templateUrl: 'public/views/acceso.html?v=9',
          controller: 'AuthController',
          publico: true,
          reloadOnUrl: false,
          redirectTo: function (params) {
            if (params.modo !== 'login' && params.modo !== 'registro') return '/login';
          },
        })
        .otherwise({ redirectTo: '/login' });
    },
  ])
  .run([
    '$rootScope',
    '$location',
    'AuthService',
    function ($rootScope, $location, AuthService) {
      const rutaPorRol = {
        DIRECTOR_GENERAL: '/director',
        ADMIN_AREA: '/admin-area',
        DOCTOR: '/doctor',
        RECEPCIONISTA: '/recepcionista',
        PACIENTE: '/paciente',
      };

      $rootScope.$on('$routeChangeStart', function (_event, next) {
        const usuario = AuthService.getUsuario();
        if (!next || next.publico) {
          if (usuario && rutaPorRol[usuario.rol]) {
            $location.path(rutaPorRol[usuario.rol]);
          }
          return;
        }

        if (!usuario) {
          $location.path('/login');
          return;
        }

        if (next.roles && next.roles.indexOf(usuario.rol) === -1) {
          $location.path(rutaPorRol[usuario.rol] || '/login');
        }
      });
    },
  ])
  .controller('MainController', [
    '$scope',
    '$rootScope',
    '$location',
    'AuthService',
    function ($scope, $rootScope, $location, AuthService) {
      const etiquetas = {
        DIRECTOR_GENERAL: 'Director General',
        ADMIN_AREA: 'Administrador de Área',
        DOCTOR: 'Doctor',
        RECEPCIONISTA: 'Recepcionista',
        PACIENTE: 'Paciente',
      };

      $scope.usuarioActual = AuthService.getUsuario();

      $scope.etiquetaRol = function (rol) {
        return etiquetas[rol] || rol;
      };

      $rootScope.$on('sesion:actualizada', function () {
        $scope.usuarioActual = AuthService.getUsuario();
      });

      $scope.cerrarSesion = function () {
        AuthService.logout().finally(function () {
          $scope.usuarioActual = null;
          $location.path('/login');
        });
      };
    },
  ]);
