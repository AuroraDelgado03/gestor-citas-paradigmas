'use strict';

const express = require('express');
const router = express.Router();
const CitaMedicaController = require('../controllers/CitaMedicaController');

const AuthService = require('../services/AuthService');
const { requerirAuth, requerirRol } = AuthService;

router.use(requerirAuth);
router.post('/', requerirRol('PACIENTE', 'RECEPCIONISTA'), CitaMedicaController.agendarCita);
router.post('/verificar-referencia', requerirRol('PACIENTE', 'RECEPCIONISTA'), CitaMedicaController.verificarReferencia);
router.put('/:id/cancelar-paciente', requerirRol('PACIENTE'), CitaMedicaController.cancelarPorPaciente);
router.put('/:id/cancelar-recepcion', requerirRol('RECEPCIONISTA'), CitaMedicaController.cancelarPorRecepcion);
router.put('/:id/cancelar-especial', requerirRol('RECEPCIONISTA'), CitaMedicaController.cancelarEspecial);
router.get('/:id/resumen-pago', requerirRol('RECEPCIONISTA'), CitaMedicaController.consultarResumenPago);
router.put('/:id/pagar', requerirRol('RECEPCIONISTA'), CitaMedicaController.registrarPago);

module.exports = router;
