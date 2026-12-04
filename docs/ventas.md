# Ventas — Spec 011

Base `/api/v1`; las respuestas JSON usan `{ ok, data, meta, error }`. Las
lecturas permiten JWT de Administrador o Vendedor. Los reportes requieren
Administrador con el permiso `Gestionar Ventas`.

## Endpoints implementados con datos físicos

| Método y ruta | Resultado |
|---|---|
| `GET /ventas?page&limit&q&estado&desde&hasta&cliente&fecha` | Lista ventas y borradores; admite `estado=EN_PROCESO`, `ACTIVA` o `ANULADA`. |
| `GET /ventas/:id` | Venta y detalle físico; devuelve `404` si no existe. |
| `GET /reportes/ventas?desde&hasta&cliente&estado&formato=pdf` | Reporte PDF usando datos existentes. |
| `GET /reportes/ventas?desde&hasta&cliente&estado&formato=xlsx&campos=codigo,total` | Exportación Excel de campos físicos permitidos. |

El reporte requiere rango `desde` y `hasta`; el límite de salida es 10 MiB.
El PDF es un reporte interno sin logo incorporado, no una factura electrónica
ni comprobante fiscal. Excel permite `id_venta`, `codigo`, `id_cliente`,
`cliente`, `documento_cliente`, `fecha`, `total`, `pago`, `saldo_pendiente`,
`tipo_transaccion`, `metodo_pago` y `estado`. Solicitar campos no almacenados
produce `501`.

## Escrituras y decisiones de negocio

| Método y ruta | Estado |
|---|---|
| `POST /ventas` | Crea un borrador `EN_PROCESO`, aplica el margen de 20% mayorista o 25% detal sobre `Producto.precio_compra`, registra sus líneas y no descuenta stock. |
| `PATCH /ventas/:id/confirmacion` | Confirma solo una venta con líneas, revalida y descuenta stock en transacción, registra la venta como `ACTIVA` y registra pago inmediato por el total. |
| `GET /ventas/:id/comprobante.pdf` | `501`: alcance fiscal pendiente TBD-03/TBD-04 y faltan campos del documento. |
| `POST /ventas/:id/productos` | Agrega unidades a ventas `EN_PROCESO`, verifica disponibilidad, aplica el margen del cliente y recalcula el total. La disponibilidad se vuelve a comprobar al confirmar. |
| `DELETE /ventas/:id/productos/:idProducto` | Quita la línea solo de ventas `EN_PROCESO` y recalcula el total. |
| `PATCH /ventas/:id/anulacion` | Anula con motivo en una transacción, restituye inventario y recupera la reserva si el pedido vinculado sigue abierto. |
| `POST /pedidos/:id/venta` | Factura el pedido una sola vez; un pedido sin crédito debe estar pagado por completo, mientras que los abonos de un pedido a crédito se copian a pago/saldo; consume reservas y registra movimientos en transacción. |

## Auditoría de FR de Spec 011

| FR | Implementación encontrada | Brecha / evidencia pendiente |
|---|---|---|
| FR-001 | Venta con cliente activo, líneas y margen 20/25 sobre el costo. | Cliente genérico “Cliente mostrador” no existe en el seed; IVA sigue TBD. |
| FR-002 | Confirmación transaccional descuenta stock y marca el pago inmediato. | No adjunta comprobante; TBD-03/TBD-04. |
| FR-003 | Rechaza cliente inactivo o venta sin productos antes de confirmar. | Falta configurar el registro de cliente mostrador. |
| FR-004 | Agrega productos a borradores, valida stock disponible y recalcula total. | IVA no calculable sin TBD-04; disponibilidad se vuelve a comprobar en confirmación. |
| FR-005 | Quita líneas solo antes de confirmar y recalcula total. | IVA no calculable sin TBD-04. |
| FR-006 | Lista con código, cliente, fecha, total, método y estado; filtros/paginación. | No probado contra MySQL. |
| FR-007 | Búsqueda combinada por ID/código/cliente/fecha. | No probado contra MySQL. |
| FR-008 | Reporte PDF filtrado, limitado a 10 MiB. | No incluye logo; no hay imagen de logo en el repositorio. MySQL/performance no probados. |
| FR-009 | Anulación Admin, motivo, bitácora y restitución de existencias en transacción. | Reembolso de dinero no especificado; MySQL pendiente. |
| FR-010 | Detalle de venta con cliente, vendedor, líneas, pago, estado y motivo. | Venta directa guarda costo histórico si migración 011 está aplicada. `Detalle_pedido` no conserva costo al crear, así que una venta facturada desde pedido no puede reconstruir el costo original. IVA/subtotal fiscales siguen sin definición. |
| FR-011 | XLSX con selección de campos permitidos y tope 10 MiB. | Solo permite campos físicos; faltan campos tributarios y prueba MySQL. |
| FR-012 | Factura pedido una sola vez; conserva líneas/precios y consume reserva. | Comprobante pendiente; la relación física usa `Ventas.pedido_id` (005), expuesta como `id_pedido`; MySQL pendiente. |
| FR-013 | Rechaza pedido sin crédito con saldo pendiente; prueba unitaria cubre el caso. | Integración y pagos reales pendientes. |
| FR-014 | No implementado: requisito es una aclaración, no una regla aprobada. | TBD-03/TBD-04: régimen, tasa y comprobante interno vs factura DIAN. |

La Spec también pide PDF con logo; no se encontró ningún PNG/JPG/SVG/WebP en el
repositorio. El archivo actual es un reporte interno y no se presenta como
comprobante de venta.

La anulación se restringe a Administrador con permiso `Gestionar Ventas`.
La salida de inventario de ventas directas respeta las reservas existentes. El
borrador no reserva stock; la confirmación vuelve a comprobar disponibilidad y
realiza la salida en la misma transacción. La facturación del pedido consume
stock y reserva una sola vez; el registro de envío no vuelve a descontar el
inventario. Los abonos aprobados previos a la facturación se reflejan al crear
la venta; abonos de bodega y aprobaciones/anulaciones posteriores actualizan el
pago y saldo de la venta activa vinculada. Las mutaciones de ventas escriben en
`HistorialCambios` y requieren la migración 003.

El estado `EN_PROCESO` usa la columna `Ventas.estado` (`VARCHAR(20)` en el
esquema base); no requiere una columna nueva. Se confirma el pago total al
invocar la ruta de confirmación porque el flujo está especificado como venta
directa de pago inmediato; la API no recibe soporte de transferencia. Si la
negociación requiere comprobar ese soporte, hace falta una decisión de negocio.

## Tablas y brechas del esquema

Consultas: `Ventas`, `Detalle_Venta`, `Clientes`, `Metodos_de_pago`, `Producto`,
`Inventario`, `Movimiento_Inventario`, `Pedidos` y `Abonos`.
La cabecera tiene `valor_total`, `pago`, `saldo_pendiente`, `tipo_transaccion`,
`estado`, `fecha_creacion`, cliente y método de pago. El detalle almacena
cantidad, precio unitario y precio total; el costo unitario histórico se guarda
en ventas directas cuando la migración 011 está aplicada. Las líneas históricas
de pedidos no contienen costo.

`Ventas.pedido_id` (expuesto como `id_pedido` en la respuesta) depende de la
migración 005; `Ventas.id_vendedor`,
`Ventas.motivo_anulacion`, `Producto.stock_reservado` y
`Detalle_Venta.costo_unitario` dependen de la 011.
`Pedidos.metodo_pago` proviene de la migración 001, ya aplicada. Aplicar
manualmente la secuencia oficial de
[`../database/PLAN_EJECUCION_MIGRACIONES.md`](../database/PLAN_EJECUCION_MIGRACIONES.md)
antes de desplegar estas escrituras. `Ventas.subtotal` y `Ventas.iva` no se
inventan: tarifa/régimen tributario
siguen sin definición (TBD-03/TBD-04). `Detalle_Venta.costo_unitario` se escribe
en ventas directas con la migración 011 aplicada y queda NULL al facturar
pedidos, pues `Detalle_pedido` no conserva el costo de origen. No se ejecutó SQL
ni se modificó la base real.

## Errores y pruebas

- `401`: JWT ausente o inválido.
- `403`: rol o permiso insuficiente.
- `404`: venta no encontrada.
- `413`: reporte mayor a 10 MiB.
- `422`: filtros, campos o contenido inválidos.
- `501`: comprobante fiscal y campos tributarios aún pendientes.

Pruebas dirigidas desde `backend/`:
`node --test tests\\venta.model.test.js tests\\ventas.*.test.js`.
La integración real está condicionada a `RUN_DB_INTEGRATION=1` y configuración
de una base de pruebas; MySQL no se ha comprobado.

## Reglas e integraciones pendientes

La implementación calcula el precio desde el costo de compra usando el margen
de `Tipo_Cliente.porcentaje`, que en los datos iniciales es 20/25. La tabla
`Tipo_Cliente` admite 0–100; la aplicación rechaza valores distintos de 20/25
para evitar aplicar un margen no definido. Los pedidos nuevos y las líneas
agregadas usan la misma regla; los pedidos existentes conservan sus precios
históricos.

Para pedidos facturados, el costo histórico no está guardado en
`Detalle_pedido`; el código deja `Detalle_Venta.costo_unitario` como NULL en ese
flujo en lugar de tomar como histórico el costo actual del producto. Para
completar trazabilidad del margen de pedidos, falta definir si se debe guardar
su costo al crear cada pedido.

La auditoría encontró una inconsistencia de nombres entre artefactos, no dos
columnas duplicadas en las migraciones: `005_add_pedido_id_ventas.sql` crea la
columna física `Ventas.pedido_id`; `011_add_pedido_venta_workflow.sql` no crea
ninguna columna de relación a pedidos; la Spec llamaba `id_pedido` a ese campo.
El código y la migración 005 ya usan `pedido_id`, y la API lo expone como
`id_pedido`. Se corrigió la tabla de datos de la Spec para documentar esta
correspondencia; no hace falta renombrar ni duplicar una columna.

Preguntas concretas aún abiertas:

- ¿El cliente genérico “Cliente mostrador” debe existir como registro activo de
  `Clientes`? No existe en los datos semilla que revisé; la API necesita su ID.
- ¿Confirmar una transferencia significa que el pago fue verificado, o debe
  exigirse soporte antes de marcar la venta pagada?
- Al anular una venta directa ya pagada, ¿se requiere registrar devolución del
  dinero y su método? La SDD define devolver existencias, no el reembolso.
- ¿El comprobante debe ser interno o fiscal, qué régimen/tarifa aplica y hay un
  logo aprobado? Estas respuestas bloquean un PDF que pueda llamarse factura.
- La Spec menciona permiso granular `ventas_anular`; el esquema/seed solo
  contiene `Gestionar Ventas` y lo asigna también a Vendedor. La ruta añade un
  control de rol Admin, que pasa las pruebas; confirmar si el permiso genérico
  es la política acordada o si se requiere granularidad adicional.
