'use strict';

angular.module('gestorCitasApp').service('AuthService', [
  '$http',
  '$rootScope',
  'API_URL',
  class AuthService {
  #http;
  #rootScope;
  #API_URL;

  constructor($http, $rootScope, API_URL) {
    this.#http = $http;
    this.#rootScope = $rootScope;
    this.#API_URL = API_URL;
  }

  getToken() {
      return localStorage.getItem('gcm_token');
  }

  getUsuario() {
      try {
        const raw = localStorage.getItem('gcm_usuario');
        return raw ? JSON.parse(raw) : null;
      } catch (_e) {
        return null;
      }
  }

  getAuthHeaders() {
      const token = this.getToken();
      return token ? { Authorization: 'Bearer ' + token } : {};
  }

  guardarSesion(token, usuario) {
      localStorage.setItem('gcm_token', token);
      localStorage.setItem('gcm_usuario', JSON.stringify(usuario));
      this.#rootScope.$broadcast('sesion:actualizada');
  }

  limpiarSesion() {
      localStorage.removeItem('gcm_token');
      localStorage.removeItem('gcm_usuario');
      this.#rootScope.$broadcast('sesion:actualizada');
  }

  login(credenciales) {
      return this.#http.post(this.#API_URL + '/auth/login', credenciales).then((res) => {
        this.guardarSesion(res.data.token, res.data.usuario);
        return res.data;
      });
  }

  logout() {
      return this.#http
        .post(this.#API_URL + '/auth/logout', {}, { headers: this.getAuthHeaders() })
        .finally(() => {
          this.limpiarSesion();
        });
  }

  registroPaciente(datos) {
      return this.#http.post(this.#API_URL + '/auth/registro-paciente', datos).then((res) => res.data);
  }
},
]);
