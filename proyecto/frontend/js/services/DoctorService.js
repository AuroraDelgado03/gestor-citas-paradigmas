'use strict';

angular.module('gestorCitasApp').service('DoctorService', [
  '$http',
  'API_URL',
  'AuthService',
  class DoctorService {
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

  obtenerCitasPendientes() {
      return this.#http.get(this.#API_URL + '/doctor/citas-pendientes', this.configAuth()).then((res) => res.data.citas);
  }

  obtenerExpediente(idPaciente) {
      return this.#http.get(this.#API_URL + '/doctor/expediente/' + idPaciente, this.configAuth()).then((res) => res.data.expediente);
  }

  registrarConsulta(datos) {
      return this.#http.post(this.#API_URL + '/doctor/consulta', datos, this.configAuth()).then((res) => res.data);
  }
},
]);
