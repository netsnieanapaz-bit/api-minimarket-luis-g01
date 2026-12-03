-- ============================================================================
-- Sistema de Gestión del Minimarket Luis S.A.C. (Grupo 01)
-- Base de datos objetivo: sistema_minimarket_luis_g01
-- Nota: Listo para importar directamente en una base de datos existente (cPanel y local)
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS sti_g01_ventas;
DROP TABLE IF EXISTS sti_g01_productos;
DROP TABLE IF EXISTS sti_g01_categorias;
DROP TABLE IF EXISTS sti_g01_usuarios;
DROP TABLE IF EXISTS sti_g01_roles;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. Tabla: sti_g01_roles
-- ============================================================================
CREATE TABLE sti_g01_roles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(50) NOT NULL,
  descripcion VARCHAR(255) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sti_g01_roles_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. Tabla: sti_g01_usuarios
-- ============================================================================
CREATE TABLE sti_g01_usuarios (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre_completo VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL,
  rol_id INT UNSIGNED NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sti_g01_usuarios_username (username),
  UNIQUE KEY uq_sti_g01_usuarios_email (email),
  KEY idx_sti_g01_usuarios_rol_id (rol_id),
  CONSTRAINT fk_sti_g01_usuarios_rol
    FOREIGN KEY (rol_id) REFERENCES sti_g01_roles (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. Tabla: sti_g01_categorias
-- ============================================================================
CREATE TABLE sti_g01_categorias (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo VARCHAR(30) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  descripcion VARCHAR(255) DEFAULT NULL,
  pasillo VARCHAR(50) NOT NULL,
  tipo_almacenamiento VARCHAR(50) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sti_g01_categorias_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. Tabla: sti_g01_productos
-- ============================================================================
CREATE TABLE sti_g01_productos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo_barras VARCHAR(50) NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  marca VARCHAR(100) NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  categoria_id INT UNSIGNED NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sti_g01_productos_codigo_barras (codigo_barras),
  KEY idx_sti_g01_productos_categoria_id (categoria_id),
  CONSTRAINT fk_sti_g01_productos_categoria
    FOREIGN KEY (categoria_id) REFERENCES sti_g01_categorias (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. Tabla: sti_g01_ventas
-- ============================================================================
CREATE TABLE sti_g01_ventas (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero_boleta VARCHAR(30) NOT NULL,
  producto_id INT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  metodo_pago ENUM('EFECTIVO','YAPE','PLIN','TARJETA') NOT NULL,
  estado ENUM('PAGADA','PENDIENTE','ANULADA') NOT NULL DEFAULT 'PAGADA',
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sti_g01_ventas_numero_boleta (numero_boleta),
  KEY idx_sti_g01_ventas_producto_id (producto_id),
  KEY idx_sti_g01_ventas_usuario_id (usuario_id),
  CONSTRAINT fk_sti_g01_ventas_producto
    FOREIGN KEY (producto_id) REFERENCES sti_g01_productos (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_sti_g01_ventas_usuario
    FOREIGN KEY (usuario_id) REFERENCES sti_g01_usuarios (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DATOS INICIALES: Roles y Usuarios (hashes generados con bcryptjs salt 10)
-- ============================================================================
INSERT INTO sti_g01_roles (id, nombre, descripcion, activo) VALUES
(1, 'ADMIN', 'Administrador general con acceso completo al sistema', 1),
(2, 'OPERADOR', 'Operador de caja y atención en minimarket', 1);

INSERT INTO sti_g01_usuarios (id, username, password_hash, nombre_completo, email, rol_id, activo) VALUES
(1, 'admin', '$2b$10$K82Yoc/XNtyAg4cyAuXVu.lahMi5xeL4XA3d8VqiQdYVNqF.JXo96', 'Luis Alberto Mendoza Quispe', 'admin@minimarketluis.pe', 1, 1),
(2, 'operador', '$2b$10$abPnBanqIbZQxZ3uafZDuummjzTiJY8BJzaw2kzWO0nTxCvNnCBPC', 'Carla Sofía Rojas Paredes', 'operador@minimarketluis.pe', 2, 1);

-- ============================================================================
-- DATOS SIMULADOS (10 registros): sti_g01_categorias
-- ============================================================================
INSERT INTO sti_g01_categorias (id, codigo, nombre, descripcion, pasillo, tipo_almacenamiento, activo) VALUES
(1, 'CAT-001', 'Abarrotes', 'Arroz, azúcar, fideos, aceites y menestras de consumo diario', 'Pasillo 1', 'Ambiente', 1),
(2, 'CAT-002', 'Lácteos y Huevos', 'Leches evaporadas, frescas, yogures, mantequillas y huevos', 'Pasillo 2', 'Refrigerado', 1),
(3, 'CAT-003', 'Bebidas y Gaseosas', 'Aguas minerales, gaseosas, jugos y bebidas rehidratantes', 'Pasillo 3', 'Refrigerado', 1),
(4, 'CAT-004', 'Panadería y Galletas', 'Panes envasados, galletas dulces, saladas y bizcochos', 'Pasillo 4', 'Ambiente', 1),
(5, 'CAT-005', 'Snacks y Golosinas', 'Papas fritas, chifles, chocolates, caramelos y frutos secos', 'Pasillo 4', 'Ambiente', 1),
(6, 'CAT-006', 'Embutidos y Quesos', 'Hot dogs, jamonadas, chorizos y quesos empacados', 'Pasillo 2', 'Refrigerado', 1),
(7, 'CAT-007', 'Conservas y Enlatados', 'Conservas de pescado, duraznos en almíbar y salsas enlatadas', 'Pasillo 1', 'Ambiente', 1),
(8, 'CAT-008', 'Limpieza del Hogar', 'Detergentes, lejías, lavavajillas y desinfectantes', 'Pasillo 5', 'Seco', 1),
(9, 'CAT-009', 'Cuidado Personal', 'Pastas dentales, jabones, champús y papel higiénico', 'Pasillo 5', 'Seco', 1),
(10, 'CAT-010', 'Congelados y Helados', 'Helados familiares, hamburguesas y verduras congeladas', 'Pasillo 6', 'Congelado', 1);

-- ============================================================================
-- DATOS SIMULADOS (10 registros): sti_g01_productos
-- ============================================================================
INSERT INTO sti_g01_productos (id, codigo_barras, nombre, marca, precio, stock, categoria_id, activo) VALUES
(1, '7750243001014', 'Arroz Superior Bolsa 1 kg', 'Costeño', 4.80, 85, 1, 1),
(2, '7750670000017', 'Leche Evaporada Entera Lata 390 g', 'Gloria', 4.20, 120, 2, 1),
(3, '7750182001025', 'Gaseosa Inca Kola Botella 1.5 L', 'Lindley', 6.50, 60, 3, 1),
(4, '7750106000455', 'Galletas Soda Field Paquete x 6', 'Field', 4.50, 50, 4, 1),
(5, '7750243003124', 'Papas Fritas Lays Clásicas 150 g', 'Lays', 5.90, 45, 5, 1),
(6, '7750885002019', 'Hot Dog de Pollo Paquete 250 g', 'San Fernando', 7.80, 35, 6, 1),
(7, '7750151000189', 'Filete de Atún en Aceite Vegetal 170 g', 'Florida', 6.20, 70, 7, 1),
(8, '7750243008815', 'Detergente en Polvo Floral 750 g', 'Bolívar', 9.50, 40, 8, 1),
(9, '7750243009126', 'Pasta Dental Triple Acción 75 ml', 'Colgate', 5.50, 55, 9, 1),
(10, '7750243010450', 'Helado Peziduri Tricolor 1 L', 'D''Onofrio', 14.90, 24, 10, 1);

-- ============================================================================
-- DATOS SIMULADOS (10 registros): sti_g01_ventas
-- ============================================================================
INSERT INTO sti_g01_ventas (id, numero_boleta, producto_id, usuario_id, cantidad, precio_unitario, total, metodo_pago, estado, activo) VALUES
(1, 'B001-000001', 1, 2, 2, 4.80, 9.60, 'EFECTIVO', 'PAGADA', 1),
(2, 'B001-000002', 2, 2, 6, 4.20, 25.20, 'YAPE', 'PAGADA', 1),
(3, 'B001-000003', 3, 2, 2, 6.50, 13.00, 'PLIN', 'PAGADA', 1),
(4, 'B001-000004', 4, 1, 3, 4.50, 13.50, 'TARJETA', 'PAGADA', 1),
(5, 'B001-000005', 5, 2, 2, 5.90, 11.80, 'YAPE', 'PAGADA', 1),
(6, 'B001-000006', 6, 2, 1, 7.80, 7.80, 'EFECTIVO', 'PAGADA', 1),
(7, 'B001-000007', 7, 1, 4, 6.20, 24.80, 'TARJETA', 'PAGADA', 1),
(8, 'B001-000008', 8, 2, 2, 9.50, 19.00, 'PLIN', 'PENDIENTE', 1),
(9, 'B001-000009', 9, 2, 1, 5.50, 5.50, 'EFECTIVO', 'ANULADA', 1),
(10, 'B001-000010', 10, 1, 2, 14.90, 29.80, 'YAPE', 'PAGADA', 1);
