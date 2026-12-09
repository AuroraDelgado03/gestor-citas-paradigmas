'use strict';

angular.module('gestorCitasApp').service('UsuarioService', [
  '$http',
  'API_URL',
  'AuthService',
  class UsuarioService {
  #http;
  #API_URL;
  #AuthService;

  constructor($http, API_URL, AuthService) {
    this.#http = $http;
    this.#API_URL = API_URL;
    this.#AuthService = AuthService;
  }

  configAuth() {
    return { headers: this.#AuthService.getAuthHeaders() };
  }

  listarEspecialidades() {
      return this.#http.get(this.#API_URL + '/auth/especialidades').then((res) => res.data.especialidades);
  }

  listarAdminsArea() {
      return this.#http.get(this.#API_URL + '/director/admins-area', this.configAuth()).then((res) => res.data.admins);
  }

  registrarAdminArea(datos) {
      return this.#http.post(this.#API_URL + '/director/admins-area', datos, this.configAuth()).then((res) => res.data);
  }

  listarPersonalArea() {
      return this.#http.get(this.#API_URL + '/admin-area/personal', this.configAuth()).then((res) => res.data);
  }

  registrarDoctor(datos) {
      return this.#http.post(this.#API_URL + '/admin-area/doctores', datos, this.configAuth()).then((res) => res.data);
  }

  registrarRecepcionista(datos) {
      return this.#http.post(this.#API_URL + '/admin-area/recepcionistas', datos, this.configAuth()).then((res) => res.data);
  }

  registrarPaciente(datos) {
      return this.#http.post(this.#API_URL + '/admin-area/pacientes', datos, this.configAuth()).then((res) => res.data);
  }
},
]);
