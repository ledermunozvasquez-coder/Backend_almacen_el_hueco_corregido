# Trazabilidad de los 31 requisitos RF

## Alcance de la matriz

Los RF-01 a RF-31 son los identificadores del encabezado de trazabilidad en
`database/schema.sql`. El SRS v1.0 expresa los mismos dominios con IDs como
`RF-VEN-01`; las Specs 001-013 usan FR/HU y no siempre guardan una relación uno
a uno con los RF del esquema. Esta matriz enlaza esas fuentes sin convertir
relación documental en aceptación funcional.

“Parcial” significa que hay código, pero queda una brecha de requisito,
dependencia, regla sin definir o integración que impide declararlo aceptado.
“Sin Spec” señala que no encontré una especificación SDD correspondiente en
001-013. El estado por módulo está detallado en
[`auditoria-bloqueos-esquema.md`](auditoria-bloqueos-esquema.md) y
[`estado-entrega.md`](estado-entrega.md).

| RF de schema.sql | Requisito resumido | SRS v1.0 relacionado | Spec SDD | Estado sustentado |
|---|---|---|---|---|
| RF-01 | Roles y permisos | RF-PER-01/02, RF-ROL-01/02 | 001 | Parcial; rutas, controles y pruebas unitarias; integración MySQL pendiente. |
| RF-02 | Gestión de usuarios | RF-USR-01/02 | 002 | Parcial; operaciones que dependen de atributos físicos continúan bloqueadas. |
| RF-03 | Gestión de clientes | RF-CLI-01 | 008 | Parcial; lectura/edición física disponible; alta completa espera decisión y columnas. |
| RF-04 | Categorías | RF-CAT-01 | 004 | Parcial; jerarquía/historial requeridos exceden el esquema actual. |
| RF-05 | Productos | RF-PRD-01/02 | 005 | Parcial; catálogo y existencias físicas implementados; cambios de esquema pendientes. |
| RF-06 | Inventario | RF-PRD-01/03, RF-COM-04, RF-VEN-04, RF-PED-03 | 005, 007, 009, 011 | Parcial; servicio transaccional y reservas requieren migración 011 y conciliación. |
| RF-07 | Proveedores | RF-PRO-01/02 | 006 | Parcial; campos del SRS no persistidos mantienen operaciones bloqueadas. |
| RF-08 | Registro de compras | RF-COM-01/02 | 007 | Parcial; lectura/reportes disponibles, escritura depende de reglas y esquema. |
| RF-09 | Inventario por compra | RF-COM-04 | 007 | Parcial; falta completar y validar ciclo de compra sobre esquema migrado. |
| RF-10 | Registro de ventas | RF-VEN-01 | 011 | Parcial; borrador usa margen definido y prueba unitaria; MySQL y recibo pendientes. |
| RF-11 | Descuento de inventario por venta | RF-VEN-04 | 011 | Parcial; confirmación ahora descuenta en transacción; integración MySQL pendiente. |
| RF-12 | Métodos de pago | Referenciado por RF-COM, RF-VEN, RF-CRE y RF-PED | 007, 009, 010, 011 | Parcial; catálogo/rutas existentes, sin Spec dedicada ni integración MySQL. |
| RF-13 | Créditos | RF-CRE-01/02/05 | 010 | Parcial; límites de mora/cupo y migraciones pendientes. |
| RF-14 | Abonos | RF-CRE-03/14 | 010 | Parcial; registro/aprobación transaccional; faltan MySQL y decisiones de cartera. |
| RF-15 | Historial de pagos | RF-CRE-03 | 010 | Parcial; relaciones dependen de 010 y la verificación MySQL no se ha realizado. |
| RF-16 | Pedidos | RF-PED-01/02 | 009 | Parcial; flujo de pedidos implementado en código, pruebas MySQL pendientes. |
| RF-17 | Plan separe | RF-PED-03 | 009 | Parcial; vencimiento/anulación automática implementados; reservas y notificación requieren verificación/decisión. |
| RF-18 | Devoluciones | Sin requisito equivalente explícito en SRS v1.0 | Sin Spec aprobada | CRUD de cabecera/detalle presente; no hay reglas de elegibilidad, límites, reembolso o aprobación ni pruebas unitarias dedicadas. Requiere decisión. |
| RF-19 | Reingreso por devolución | Sin requisito equivalente explícito en SRS v1.0 | Sin Spec aprobada | No se encontró flujo que actualice inventario al registrar una devolución; no implementado/acreditado. Requiere decisión. |
| RF-20 | Consulta de productos | RF-PRD-02/03 | 005 | Parcial; búsquedas y alertas con las columnas que sí existen. |
| RF-21 | Consulta de ventas | RF-VEN-03 | 011 | Parcial; listados/detalle y pruebas unitarias; datos reales no validados. |
| RF-22 | Consulta de compras | RF-COM-03 | 007 | Parcial; lectura y reportes físicos; MySQL pendiente. |
| RF-23 | Consulta de clientes | RF-CLI-01 | 008 | Parcial; lectura física disponible; integración pendiente. |
| RF-24 | Consulta de proveedores | RF-PRO-02 | 006 | Parcial; acceso de lectura por rol implementado; MySQL pendiente. |
| RF-25 | Alertas de stock mínimo | RF-PRD-03 | 005 | Parcial; indicadores/consultas disponibles, aviso y esquema completo no validados. |
| RF-26 | Anulación de ventas | RF-VEN-03 | 011 | Parcial; anula y repone inventario con motivo; decisión de reembolso sigue abierta. |
| RF-27 | Anulación de compras | RF-COM-02 | 007 | Parcial; flujo de escritura pendiente por esquema/decisión. |
| RF-28 | Anulación de créditos/abonos | RF-CRE-02/03 | 010 | Parcial; lógica de saldos presente en transacción; MySQL pendiente. |
| RF-29 | Comprobantes y pedidos | RF-VEN-02, RF-PED-01 | 009, 011 | Parcial; PDF de pedido/reporte interno en código; comprobante de venta espera TBD-03/TBD-04. |
| RF-30 | Protección de datos personales | RNF-PRI-01, RF-USR-02, RF-CLI-01 | 002, 003, 008 | Parcial; controles y límites documentados, consentimiento y soporte físico incompletos. |
| RF-31 | Trazabilidad de operaciones | RNF-SEG-02 | 001, 007, 009, 010, 011 | Parcial; bitácora soportada por migración 003 y mutaciones de ventas ya la escriben; esquema e integración pendientes. |

## Verificación de cardinalidad

La tabla de `database/schema.sql` contiene 31 filas RF numeradas. El SRS v1.0
contiene 31 filas de requerimientos en sus tablas funcionales, con IDs de
dominio distintos. La matriz conserva ambos conjuntos y no afirma que todos
estén aprobados o completos.

## Decisiones abiertas para Ventas

- Confirmar si el registro “Cliente mostrador” debe crearse como cliente activo
  y qué atributos/ID debe usar el canal de bodega.
- Confirmar si la acción de confirmar venta basta para verificar el pago por
  transferencia o si se debe exigir soporte.
- Definir si anular una venta ya pagada debe crear un reembolso y cómo se
  registra; la regla actual solo especifica devolver existencias.
- Definir régimen, tarifa de IVA y naturaleza interna/fiscal del comprobante
  (TBD-03/TBD-04), y proporcionar un logo aprobado si es obligatorio.
- La Spec 011 usa el nombre lógico `id_pedido`; la columna física es
  `Ventas.pedido_id` desde la migración 005 y la API la expone como `id_pedido`.
  La migración 011 no agrega otra relación de pedido.
- No se encontró una definición para RF-18/RF-19 en el SRS v1.0. No inferirla de
  RF-PED-03; véanse las preguntas de [`PENDIENTES_DECISIONES_NEGOCIO.md`](PENDIENTES_DECISIONES_NEGOCIO.md).
# Evidencia de validación adicional (2026-12-04)

La ejecución de cierre más reciente registró `npm.cmd test`: 241 pruebas, 228
aprobadas, 0 fallidas y 13 omitidas por requerir MySQL. Las colecciones Postman
son 14/14 JSON válidos (287 solicitudes); Newman 6.2.3 está instalado, pero no
se ejecutó porque no se verificó un entorno API aislado. No se conectó a MySQL ni se
aplicaron migraciones. Por eso esta evidencia no convierte ningún RF parcial
en aceptado ni valida los RF contra el esquema desplegado. Véase
[`INFORME_FINAL_VALIDACION.md`](INFORME_FINAL_VALIDACION.md).


## Evidencia de integración MySQL (2026-12-04)

- Destino verificado: `almacen_test` con `backend_test_user` en loopback/MariaDB 10.4.32. No se consultó ni modificó `almacen`.
- Pruebas por base: 12/13 aprobadas. Pasa el esquema de migraciones 003–011; falla la operación documentada HU-06 de Spec 001 porque el endpoint de estado de roles no está registrado (HTTP 404). La Spec describe campos de estado que no existen en `ROL` ni `Permisos` del esquema probado.
- La suite unitaria pasó 228/228; 13 pruebas MySQL se omitieron en esa ejecución unitaria y se corrieron por separado. En la verificación de sintaxis pasaron 241 archivos JavaScript.
- El único resultado RF que cambia es que las consultas de integración de los módulos ahora sí tienen evidencia en esta base de prueba. No se considera que esto certifique el esquema de producción ni la aceptación de ningún requisito; HU-06 queda pendiente hasta decisión y migración aprobada.

## RF-ROL-09 / RF-ROL-10 — validación de HU-06 (2026-12-04)

Estado: **implementado y probado en base aislada**. Evidencia: `PATCH /api/v1/roles/:id/estado`, validación de estados `activo`/`inactivo`, protección de roles base y usuarios activos, auditoría del cambio y ejecución de prueba de integración contra `almacen_test` (1/1), además de suite integrada completa 13/13. La migración 012 incorpora los campos de estado con default activo sin tocar claves foráneas existentes.

La trazabilidad funcional ya tiene evidencia de código, migración y pruebas en almacen_test. La aplicación en el entorno real de entrega sigue pendiente de una ventana/aprobación de despliegue; no extrapolar el resultado de test a producción.

### Reejecución final (2026-12-04)

Con el chequeo y la asignación de roles serializados en una transacción, la validación quedó: prueba de rol 1/1; suite MySQL 13/13; unitarias `npm.cmd test` 231 aprobadas, 0 fallidas, 13 integraciones omitidas; sintaxis 241/241. HU-06, sus restricciones de estado y el acceso de usuarios con rol inactivo están cubiertos por código/migración y pruebas. La evidencia de base corresponde exclusivamente a `almacen_test`.
