CREATE DATABASE IF NOT EXISTS smart_telecom
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smart_telecom;

CREATE TABLE IF NOT EXISTS clients (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(25) NOT NULL UNIQUE,
  plan VARCHAR(80) NOT NULL,
  consumed_gb DECIMAL(10,2) NOT NULL DEFAULT 0,
  data_limit_gb DECIMAL(10,2) NOT NULL,
  balance_kz DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('ATIVO', 'INATIVO') NOT NULL DEFAULT 'ATIVO',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_clients_status (status),
  INDEX idx_clients_name (name)
) ENGINE=InnoDB;

-- Dados demonstrativos para testar o dashboard.
INSERT INTO clients (name, phone, plan, consumed_gb, data_limit_gb, balance_kz, status)
VALUES
('Carlos Manuel', '923000001', 'Internet 10 GB', 12.00, 10.00, 500.00, 'ATIVO'),
('Maria José', '923000002', 'Internet 10 GB', 4.00, 10.00, 1200.00, 'ATIVO'),
('Pedro António', '923000003', 'Internet 15 GB', 15.00, 15.00, 300.00, 'ATIVO'),
('Ana Paula', '923000004', 'Internet 10 GB', 8.00, 10.00, 800.00, 'ATIVO'),
('Manuel João', '923000005', 'Internet 5 GB', 1.50, 5.00, 250.00, 'INATIVO')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  plan = VALUES(plan);
