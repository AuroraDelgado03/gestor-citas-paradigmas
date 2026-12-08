'use strict';

const UsuarioService = require('../services/UsuarioService');

class DirectorGeneralController {
  constructor() {
    this.registrarAdminArea = this.registrarAdminArea.bind(this);
    this.listarAdminsArea = this.listarAdminsArea.bind(this);
    this.listarEspecialidades = this.listarEspecialidades.bind(this);
  }

  async registrarAdminArea(req, res, next) {
    try {
      const admin = await UsuarioService.registrarAdministradorArea(req.usuario, req.body);
      res.status(201).json({ ok: true, admin });
    } catch (err) {
      next(err);
    }
  }

  async listarAdminsArea(_req, res, next) {
    try {
      const admins = await UsuarioService.listarAdministradoresArea();
      res.json({ ok: true, admins });
    } catch (err) {
      next(err);
    }
  }

  async listarEspecialidades(_req, res, next) {
    try {
      const especialidades = await UsuarioService.listarEspecialidades();
      res.json({ ok: true, especialidades });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new DirectorGeneralController();
