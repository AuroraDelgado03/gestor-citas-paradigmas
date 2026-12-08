'use strict';

angular.module('gestorCitasApp').service('CitaService', ['$http', 'API_URL', 'AuthService', class CitaService {
  #http;
  #api;
  #auth;

  constructor($http, API_URL, AuthService) {
    this.#http = $http;
    this.#api = API_URL;
    this.#auth = AuthService;
  }

  config(params) {
    return { headers: this.#auth.getAuthHeaders(), params };
  }

  agendarCita(datosCita) {
      return this.#http.post(this.#api + '/citas', datosCita, this.config());
  }

  cancelarPorPaciente(idCita) {
      return this.#http.put(this.#api + '/citas/' + idCita + '/cancelar-paciente', {}, this.config());
  }

  cancelarPorRecepcion(idCita) {
      return this.#http.put(this.#api + '/citas/' + idCita + '/cancelar-recepcion', {}, this.config());
  }

  cancelarEspecial(idCita, motivo, canceladaPor) {
      return this.#http.put(this.#api + '/citas/' + idCita + '/cancelar-especial', {
        motivo: motivo,
        canceladaPor: canceladaPor
      }, this.config());
  }

  registrarPago(idCita, metodo, referenciaBancaria) {
    return this.#http.put(this.#api + '/citas/' + idCita + '/pagar', { metodo, referenciaBancaria }, this.config());
  }

  consultarResumenPago(idCita) {
    return this.#http.get(this.#api + '/citas/' + idCita + '/resumen-pago', this.config());
  }

  consultarEspecialidades() {
    return this.#http.get(this.#api + '/auth/especialidades', this.config());
  }

  obtenerPerfilPaciente() {
      return this.#http.get(this.#api + '/pacientes/perfil', this.config());
  }

  obtenerMisCitasPaciente() {
      return this.#http.get(this.#api + '/pacientes/mis-citas', this.config());
  }

  registrarPacienteRecepcion(datosPaciente) {
      return this.#http.post(this.#api + '/recepcion/pacientes', datosPaciente, this.config());
  }

  consultarCatalogo(rol) {
      return this.#http.get(this.#api + '/recepcion/catalogos/' + rol, this.config());
  }

  consultarDoctores(especialidadId) {
      return this.#http.get(this.#api + '/recepcion/catalogos/doctores', this.config({ especialidadId: especialidadId }));
  }

  consultarDisponibilidad(idDoctor, fecha) {
      return this.#http.get(this.#api + '/recepcion/disponibilidad/' + idDoctor, this.config({ fecha: fecha }));
  }

  consultarHorariosDoctor(idDoctor) {
      return this.#http.get(this.#api + '/recepcion/horarios-doctor/' + idDoctor, this.config());
  }
}]);
