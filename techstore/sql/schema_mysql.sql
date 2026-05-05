-- ============================================================
-- TECHSTORE - Schema para MySQL / MySQL Workbench
-- ============================================================
 
CREATE DATABASE IF NOT EXISTS techstore_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE techstore_db;
 
-- ============================================================
-- TABLA: tiendas
-- ============================================================
CREATE TABLE IF NOT EXISTS tiendas (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    nombre         VARCHAR(100) NOT NULL,
    ciudad         VARCHAR(100) NOT NULL,
    activo         TINYINT(1) DEFAULT 1,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP
);
 
-- ============================================================
-- TABLA: roles
-- ============================================================
CREATE TABLE IF NOT EXISTS roles (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    nombre         VARCHAR(50) NOT NULL UNIQUE,
    descripcion    TEXT,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP
);
 
-- ============================================================
-- TABLA: usuarios
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    email            VARCHAR(150) NOT NULL UNIQUE,
    password_hash    VARCHAR(255) NOT NULL,
    nombre_completo  VARCHAR(150) NOT NULL,
    tienda_id        INT,
    mfa_habilitado   TINYINT(1) DEFAULT 1,
    mfa_secret       VARCHAR(10),
    mfa_expira_en    DATETIME,
    mfa_intentos     INT DEFAULT 0,
    activo           TINYINT(1) DEFAULT 1,
    login_intentos   INT DEFAULT 0,
    bloqueado_hasta  DATETIME,
    fecha_creacion   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tienda_id) REFERENCES tiendas(id) ON DELETE SET NULL
);
 
-- ============================================================
-- TABLA: usuario_roles
-- ============================================================
CREATE TABLE IF NOT EXISTS usuario_roles (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id       INT NOT NULL,
    rol_id           INT NOT NULL,
    asignado_por     INT,
    fecha_asignacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_usuario_rol (usuario_id, rol_id),
    FOREIGN KEY (usuario_id)   REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (rol_id)       REFERENCES roles(id)    ON DELETE CASCADE,
    FOREIGN KEY (asignado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);
 
-- ============================================================
-- TABLA: productos
-- ============================================================
CREATE TABLE IF NOT EXISTS productos (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    nombre               VARCHAR(150) NOT NULL,
    descripcion          TEXT,
    precio               DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
    stock                INT NOT NULL DEFAULT 0,
    categoria            VARCHAR(100),
    tienda_id            INT NOT NULL,
    es_premium           TINYINT(1) DEFAULT 0,
    creado_por           INT,
    fecha_creacion       DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tienda_id)  REFERENCES tiendas(id)   ON DELETE CASCADE,
    FOREIGN KEY (creado_por) REFERENCES usuarios(id)  ON DELETE SET NULL
);
 
-- ============================================================
-- TABLA: audit_log
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_log (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id  INT,
    accion      VARCHAR(50)  NOT NULL,
    recurso     VARCHAR(50)  NOT NULL,
    recurso_id  INT,
    detalle     TEXT,
    ip_address  VARCHAR(45),
    resultado   VARCHAR(20)  NOT NULL,
    fecha       DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);
 
-- ============================================================
-- DATOS INICIALES (Seeds)
-- ============================================================
 
INSERT INTO tiendas (nombre, ciudad) VALUES
    ('TechStore Lima Centro', 'Lima'),
    ('TechStore Miraflores',  'Lima'),
    ('TechStore Arequipa',    'Arequipa');
 
INSERT INTO roles (nombre, descripcion) VALUES
    ('Admin',    'Acceso total al sistema, gestión de usuarios y roles'),
    ('Gerente',  'Gestión de productos de su tienda y reportes'),
    ('Empleado', 'Consulta de productos y actualización de stock'),
    ('Auditor',  'Solo lectura de todos los datos y generación de reportes');