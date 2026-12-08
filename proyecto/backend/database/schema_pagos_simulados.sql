CREATE TABLE IF NOT EXISTS pagos_simulados (
  referencia VARCHAR(64) PRIMARY KEY,
  monto DECIMAL(10, 2) NOT NULL,
  estado ENUM('CONFIRMADO', 'PENDIENTE') NOT NULL,
  id_cita INT NULL,
  INDEX idx_pago_simulado_cita (id_cita),
  CONSTRAINT fk_pago_simulado_cita FOREIGN KEY (id_cita) REFERENCES citas_medicas(id_cita)
) ENGINE=InnoDB;

INSERT IGNORE INTO pagos_simulados (referencia, monto, estado) VALUES
  ('SIM-100-001', 100.00, 'CONFIRMADO'),
  ('SIM-100-002', 100.00, 'CONFIRMADO'),
  ('SIM-100-003', 100.00, 'CONFIRMADO'),
  ('SIM-100-004', 100.00, 'CONFIRMADO'),
  ('SIM-150-001', 150.00, 'CONFIRMADO'),
  ('SIM-250-001', 250.00, 'CONFIRMADO'),
  ('SIM-350-001', 350.00, 'CONFIRMADO'),
  ('SIM-400-001', 400.00, 'CONFIRMADO'),
  ('SIM-400-002', 400.00, 'CONFIRMADO'),
  ('SIM-PEND-001', 100.00, 'PENDIENTE');

CREATE TABLE IF NOT EXISTS pagos_saldo (
  id_cita INT PRIMARY KEY,
  monto DECIMAL(10, 2) NOT NULL,
  metodo ENUM('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_DEBITO') NOT NULL,
  referencia_bancaria VARCHAR(64) NULL,
  registrado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pago_saldo_cita FOREIGN KEY (id_cita) REFERENCES citas_medicas(id_cita),
  CONSTRAINT fk_pago_saldo_referencia FOREIGN KEY (referencia_bancaria) REFERENCES pagos_simulados(referencia)
) ENGINE=InnoDB;
