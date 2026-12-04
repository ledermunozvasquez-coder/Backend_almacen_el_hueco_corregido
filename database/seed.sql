-- ============================================================
-- SEED SQL — DATOS DE PRUEBA PARA ESPECS 009, 010, 011, 012
-- Almacén El Hueco (Medellín)
-- ============================================================
USE almacen;

-- ============================================================
-- USUARIOS ADICIONALES PARA PRUEBAS DE ROLES
-- ============================================================
-- Usuario vendedor para pruebas de permisos restringidos
INSERT INTO Usuario (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, estado, direccion, telefono,
    correo, contrasenia, autorizacion_datos, fecha_autorizacion,
    fecha_creacion, fecha_actualizacion, ROL_id
) VALUES
('Cédula','1122334455','Carlos',NULL,'Mendoza',NULL,
    1,'Calle 10 # 20-30, Medellín','3001112233','carlos.mendoza@elhueco.com',
    SHA2('vendedor123',256),1,'2026-09-01 08:00:00','2026-09-01','2026-09-01',2);

-- Usuario cliente para pruebas de portal del cliente
INSERT INTO Usuario (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, estado, direccion, telefono,
    correo, contrasenia, autorizacion_datos, fecha_autorizacion,
    fecha_creacion, fecha_actualizacion, ROL_id
) VALUES
('Cédula','2233445566','Ana',NULL,'García',NULL,
    1,'Carrera 15 # 40-50, Medellín','3002223344','ana.garcia@email.com',
    SHA2('cliente123',256),1,'2026-09-01 08:00:00','2026-09-01','2026-09-01',2);

-- ============================================================
-- CLIENTES ADICIONALES PARA PRUEBAS
-- ============================================================
-- Cliente mayorista con crédito
INSERT INTO Clientes (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, telefono, correo,
    fecha_creacion, fecha_actualizacion, estado_cliente, Tipo_Cliente_id
) VALUES
('NIT','900123456','Moda Express',NULL,NULL,NULL,
    '3203334455','ventas@modaexpress.com','2026-09-05','2026-09-05',1,1),
('Cédula','3344556677','Lucía',NULL,'Pérez',NULL,
    '3154445566','lucia.perez@email.com','2026-09-06','2026-09-06',1,2);

-- ============================================================
-- PEDIDOS ADICIONALES PARA PRUEBAS (Spec 009)
-- ============================================================
INSERT INTO Pedidos (
    codigo, fecha_pedido, observaciones, estado, fecha_vencimiento,
    fecha_creacion, fecha_actualizacion, Clientes_id, Usuario_id,
    metodo_pago, subtotal, iva, total, total_abonado, saldo,
    requiere_envio, transportadora, numero_guia, motivo_anulacion
) VALUES
('PED-002','2026-09-12','Pedido de camisetas','confirmado','2026-09-13 10:00:00',
    '2026-09-12','2026-09-12',2,2,
    'credito', 50000.00, 9500.00, 59500.00, 0.00, 59500.00,
    0, NULL, NULL, NULL),
('PED-003','2026-09-13','Pedido para envío a Pereira','entregado','2026-09-14 10:00:00',
    '2026-09-13','2026-09-13',3,2,
    'efectivo', 75000.00, 14250.00, 89250.00, 89250.00, 0.00,
    1, 'Servientrega', 'GUIA-123456', NULL),
('PED-004','2026-09-14','Pedido pendiente de pago','pendiente',NULL,
    '2026-09-14','2026-09-14',2,2,
    'efectivo', 25000.00, 4750.00, 29750.00, 0.00, 29750.00,
    0, NULL, NULL, NULL);

-- DETALLE PEDIDO para PED-002
INSERT INTO Detalle_pedido (
    Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id
) VALUES
(1, 2, 25000.00, 50000.00, 2);

-- DETALLE PEDIDO para PED-003
INSERT INTO Detalle_pedido (
    Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id
) VALUES
(5, 1, 75000.00, 75000.00, 3);

-- DETALLE PEDIDO para PED-004
INSERT INTO Detalle_pedido (
    Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id
) VALUES
(2, 1, 25000.00, 25000.00, 4);

-- ============================================================
-- CRÉDITOS Y ABONOS ADICIONALES PARA PRUEBAS (Spec 010)
-- ============================================================
INSERT INTO Credito (
    cupo_maximo, cuotas, saldo_pendiente, fecha_creacion,
    fecha_actualizacion, estado_credito, Clientes_id
) VALUES
(5000000.00, 12, 300000.00, '2026-09-10', '2026-09-10', 'Vigente', 4);

INSERT INTO Abonos (
    monto, fecha, observaciones, Credito_id, Metodos_de_pago_id
) VALUES
(100000.00, '2026-09-11 10:00:00', 'Abono mensual septiembre', 2, 2);

-- ============================================================
-- VENTAS ADICIONALES PARA PRUEBAS (Spec 011)
-- ============================================================
INSERT INTO Ventas (
    codigo, valor_total, pago, saldo_pendiente, fecha_creacion,
    fecha_actualizacion, tipo_transaccion, estado, Clientes_id,
    Metodos_de_pago_id, Credito_id
) VALUES
('VT-003', 50000.00, 50000.00, 0.00, '2026-09-15 09:00:00',
    '2026-09-15 09:00:00', 'Efectivo', 'ACTIVA', 3, 1, NULL),
('VT-004', 150000.00, 50000.00, 100000.00, '2026-09-16 14:30:00',
    '2026-09-16 14:30:00', 'Crédito', 'ACTIVA', 4, 5, 2);

-- DETALLE VENTA para VT-003
INSERT INTO Detalle_Venta (
    cantidad, precio_unitario, precio_total, Ventas_id, Producto_id
) VALUES
(2, 25000.00, 50000.00, 3, 1);

-- DETALLE VENTA para VT-004
INSERT INTO Detalle_Venta (
    cantidad, precio_unitario, precio_total, Ventas_id, Producto_id
) VALUES
(2, 67500.00, 135000.00, 4, 3),
(1, 15000.00, 15000.00, 4, 1);
