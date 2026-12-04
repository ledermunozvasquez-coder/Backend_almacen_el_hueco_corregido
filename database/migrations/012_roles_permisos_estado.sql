-- Migración 012: estado activo/inactivo para roles y permisos (Spec 001, HU-06).
-- Compatible con MariaDB 10.4 y MySQL 8: solo agrega columnas con valor por
-- defecto; los registros existentes conservan sus datos y quedan activos.
-- HistorialCambios ya se crea en la migración 003; no se duplica ni se alteran
-- claves foráneas.
-- Aplicar una sola vez después de las migraciones existentes (001-011) y antes
-- de habilitar el endpoint HU-06; requiere la tabla de auditoría de 003.

ALTER TABLE ROL
    ADD COLUMN estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo';

ALTER TABLE Permisos
    ADD COLUMN estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo';
