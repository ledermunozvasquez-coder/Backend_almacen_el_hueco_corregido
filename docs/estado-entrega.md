# Estado de entrega del backend

## Dictamen

**No se declara terminado.** El codigo contiene avances funcionales y se ejecutó la validación de cierre sobre el entorno aislado `almacen_test` (nunca sobre `almacen`):

- Pruebas de integracion MySQL contra `almacen_test`: 13/13 aprobadas (acceso, categorias, clientes, compras, creditos/abonos, indicadores, esquema 003-011, pedidos, productos, proveedores, usuarios, ventas). Esquema y datos de prueba confirmados (`database/test/01_bootstrap.sql`, `02_seed.sql`, migracion 012 con columnas `estado` en `rol`/`permisos`).
- Newman: las 14 colecciones ejecutadas, 287 solicitudes y 289 aserciones, 0 fallos; sin HTTP 500 ni conexiones `undefined`. La ruta `PATCH /roles/:id/estado` esta registrada y operativa (HU-01/HU-06 verificadas).
- Base `almacen_test` restaurada a los fixtures: rol `Administrador` con los 6 permisos y usuario base `Clara` activo (rol Administrador). No se conecto ni se modifico la base `almacen`.
- Puerto 3306 responde; credenciales de prueba solo en `backend/.env.test` (no versionadas).
- La clave `OPENROUTESERVICE_API_KEY` no esta configurada en el entorno de este proyecto y no se ha probado una llamada real de cotizacion.
- El comprobante de venta sigue respondiendo `501` por TBD-03/TBD-04; IVA y reembolso de una venta anulada siguen sin regla aprobada.
- La anulacion automatica de pedidos vencidos ya cuenta con un programador cada cinco minutos, revalidacion transaccional y pruebas unitarias; la verificacion en MySQL aislado se ejecuto (13/13 pruebas de integracion) y sigue pendiente la notificacion al cliente.
- La rubrica fue suministrada por el solicitante y se incluye una evaluacion provisional mas abajo.
- Las Specs 001-012 conservan citas históricas a un SRS v2.0 que no está disponible; se marcaron como no verificadas. La única fuente normativa localizada es SRS v1.0. La integración de envíos de Spec 013 es una extensión y debe reportarse separada del alcance declarado por SRS v1.0.
- Las migraciones pendientes para despliegue no se aplicaron sobre ninguna base existente; requieren respaldo, validaciones previas y aprobacion del responsable de la base.

El inventario total contiene **159 rutas registradas**. La coleccion Postman unificada se sincronizo a esas 159 rutas: se retiraron ocho solicitudes que no correspondian a rutas reales y se agregaron las cinco rutas que faltaban. Tener una ruta registrada no significa que el requerimiento este completo o que se haya validado contra MySQL.

## Fuentes y limites de evaluacion

- SRS disponible: [`../../v1.0/SRS-Almacen_El_hueco-v1.0.md`](../../v1.0/SRS-Almacen_El_hueco-v1.0.md).
- La evaluacion usa la rubrica compartida por el solicitante en la conversacion; no se ha agregado una copia local de ese documento.
- La trazabilidad de los 31 RF numerados en `database/schema.sql` está en [`trazabilidad-rf.md`](trazabilidad-rf.md); esa relación documental no certifica aceptación funcional.
- La matriz historica de Specs 001-008 esta en [`auditoria-bloqueos-esquema.md`](auditoria-bloqueos-esquema.md). Sus porcentajes/contadores anteriores no se usan como resultado de este cierre; se deben interpretar como diagnostico previo, no como certificacion actual.
- El README raiz describe el flujo de spec-kit, no el arranque del backend. La guia de ejecucion actual es [`../README.md`](../README.md).

## Evaluacion provisional segun la rubrica compartida

**Resultado estimado: 46/100. No aprueba.** La suma es provisional porque no se han probado MySQL ni OpenRouteService en vivo; la rubrica exige C1 al menos en nivel Bueno y ningun criterio Insuficiente, y C1/C6 quedan por debajo de esos umbrales.

| Criterio | Puntaje estimado | Nivel | Evidencia y brecha principal |
|---|---:|---|---|
| C1 Cobertura de specs | 0/25 | Insuficiente | E estimado: 3.0/12 specs base. 001 obtiene 1; 002, 010, 011 y 012 obtienen 0.5 provisional; las demas no cubren todas sus HU P1. La adicional 013 no entra en E. |
| C2 Validaciones y reglas | 15/15 | Excelente, provisional | La suite local registro 215 pruebas aprobadas, 0 fallidas y 13 omitidas (MySQL); incluye mas de diez escenarios de error con mocks. Esto no sustituye la verificacion de reglas dependientes de MySQL. |
| C3 HTTP y sobre de error | 7/10 | Bueno | El middleware conserva el sobre `{ok,data,meta,error}` y hay pruebas del helper; funcionalidades pendientes responden 501/503 en vez de completar sus flujos. |
| C4 Propuesta de API externa | 6/8 | Bueno | Spec 013 propone geocodificacion Nominatim y rutas OpenRouteService con valor agregado; sigue en Draft y la integracion real no esta demostrada. |
| C5 Implementacion de API externa | 5/12 | Aceptable | Codigo con variables `.env`, timeout, cache y mapeo 502/503/504; el servicio geocodifico en vivo con Nominatim. Falta clave ORS y cotizacion real; las pruebas MySQL siguen omitidas. |
| C6 SDD / spec-kit | 0/10 | Insuficiente | Solo 4/13 specs (31%) tienen al menos 80% de tareas marcadas `[x]`; no hay evidencia de ejecucion de `clarify`/`analyze` por spec. |
| C7 Gitflow | 3/8 | Aceptable | Existen `main`, `develop`, `release/1.0.0` y tag `v1.0.0`; faltan ramas visibles para cada spec, remoto configurado y evidencia de PRs. |
| C8 Pruebas documentadas | 6/8 | Bueno | Hay 13 colecciones por modulo mas la unificada. La ejecucion previa contra stubs queda registrada, pero no pudo repetirse en esta revision porque no hay stub local configurado; se verificaron los 14 JSON y sus scripts de prueba. Falta validar el backend real. |
| C9 Entregables/repo | 4/4 | Excelente | Un repositorio con README, schema, seed, CAMBIOS y `.env.example` en `backend/`. No se detectaron `.env` ni `node_modules` versionados; `pdfkit`/`exceljs` estan justificados en planes. |

Muestra de diez escenarios negativos ejecutados sin fallos en `npm test`:

1. Solicitud protegida sin token (`roles.middleware.test.js`).
2. Token vencido o con subject invalido (`roles.middleware.test.js`).
3. Usuario sin rol/permisos requeridos (`roles.middleware.test.js`).
4. Campos de entrada invalidos, sin devolver el valor enviado (`validar-campos.test.js`).
5. Nombre de rol duplicado (`roles.routes.test.js`).
6. Nombre de categoria duplicado (`categorias.service.test.js`).
7. Eliminar categoria con productos asociados (`categorias.service.test.js`).
8. Crear pedido con stock insuficiente (`pedidos.service.test.js`).
9. Registrar abono superior al saldo (`creditos-abonos.service.test.js`).
10. Cotizar ruta sin clave ORS configurada (`envio.service.test.js`).

### Base del calculo C1

| Spec | E | Motivo resumido |
|---|---:|---|
| 001 Roles y permisos | 1 | Rutas y flujos cubiertos por capas y pruebas segun la auditoria de codigo. |
| 002 Gestion de usuarios | 0.5 | HU P1 de crear, listar y cambiar estado estan disponibles; eliminacion queda bloqueada. |
| 003 Gestion de acceso | 0 | Recuperar/restablecer contrasena y registro P1 no implementados por falta de soporte fisico y decision de correo. |
| 004 Categorias | 0 | La creacion P1 con categoria padre no se cumple; faltan jerarquia e historial. |
| 005 Productos | 0 | Operaciones P1 de creacion/edicion/estado estan bloqueadas por brechas del esquema. |
| 006 Proveedores | 0 | Crear proveedor P1 bloqueado por atributos fisicos ausentes. |
| 007 Compras | 0 | Crear compra y gestionar sus productos P1 no estan implementados. |
| 008 Clientes | 0 | Crear cliente P1 bloqueado por ficha, consentimiento y relacion con usuario ausentes. |
| 009 Pedidos | 0 | La anulacion automatica esta implementada y tiene pruebas unitarias; notificacion al cliente y verificacion MySQL pendientes. El valor conservador no se recalcula sin validar todos los escenarios P1 e integracion. |
| 010 Creditos y abonos | 0.5 | Flujos P1 presentes en codigo; dependen de reglas pendientes y de migraciones no validadas. |
| 011 Ventas | 0.5 | Margen, borrador/edicion/confirmacion y stock se implementaron y probaron por unidad; comprobante/IVA e integración MySQL pendientes. |
| 012 Desempeno | 0.5 | No tiene HU P1; las cuatro rutas existen, aunque varios indicadores y filtros son parciales. |

Los valores de C1 son una lectura conservadora de la cobertura actual, no una certificacion de aceptacion: las 13 pruebas de integracion omitidas impiden acreditar ejecucion contra MySQL. Aunque la suma de criterios no-C1 pudiera variar al ejecutar la muestra oficial del evaluador, el proyecto no supera el requisito de E >= 10.5 y queda no aprobable mientras C1 o C6 sean Insuficientes.

### Acciones de cierre priorizadas

1. Preparar una base aislada cuyo nombre termine en `_test`, configurar credenciales solo en `.env` y ejecutar las migraciones aprobadas y `npm run test:integration` contra esa base; nunca usar la base indicada actualmente en `.env`, que no es de pruebas.
2. Completar operaciones P1 bloqueadas, empezando por 003-008 y flujos P1 de 011; no inventar campos o reglas que requieren aprobacion. En 009 siguen pendientes el aviso al cliente y la validacion MySQL del proceso automatico.
3. Configurar `OPENROUTESERVICE_API_KEY` localmente y guardar evidencia de una cotizacion real; mantener la clave fuera de Git y Postman.
4. Completar y marcar las tareas solo despues de validar historias; registrar `clarify`/`analyze` y commits por cada spec desde `develop`.
5. Publicar ramas por spec, abrir PRs contra `develop`, hacer merge de `release/1.0.0` a `main` y confirmar el tag en el remoto.
6. Newman ya valida las 13 colecciones por modulo y la coleccion unificada. Se probaron todas contra stubs locales; queda ejecutar la misma suite contra el backend con datos de prueba aislados.

## Endpoints de Specs 009-013

Los estados de esta matriz separan logica presente en codigo, dependencia de migraciones y evidencia de integracion. “Implementado en codigo” no equivale a probado en una base migrada.

### Spec 009 — Pedidos

| Metodo y ruta | Estado actual |
|---|---|
| `GET /pedidos` | Implementado; incluye filtros, paginacion y alcance por rol. MySQL pendiente. |
| `GET /pedidos/:id` | Implementado; detalle sujeto a alcance del usuario. MySQL pendiente. |
| `POST /pedidos` | Implementado transaccionalmente; depende de `004` y `011`, y de conciliar reservas historicas antes del despliegue. |
| `POST /clientes/me/pedidos` | Implementado; requiere el enlace cliente-cuenta de `010`. Notificacion de correo no implementada (TBD-02). |
| `GET /clientes/me/pedidos` | Implementado; requiere el enlace cliente-cuenta de `010`. |
| `POST /pedidos/:id/productos` | Implementado con validacion/transaccion; requiere reservas de `011`. |
| `DELETE /pedidos/:id/productos/:idProducto` | Implementado con liberacion transaccional; requiere reservas de `011`. |
| `PATCH /pedidos/:id/estado` | Implementado. La anulacion automatica se inicia tras conectar MySQL, ejecuta cada cinco minutos y vuelve a comprobar elegibilidad dentro de una transaccion con bloqueo de pedido. La notificacion al cliente sigue pendiente. |
| `PATCH /pedidos/:id/anulacion` | Implementado transaccionalmente con motivo; requiere las columnas de `011`. |
| `GET /pedidos/:id/pdf` | Implementado en codigo; no validado con MySQL migrado. |
| `GET /pedidos/por-vencer` | Implementado como consulta de alertas; el proceso automatico de anulacion es independiente y se ejecuta en segundo plano. |
| `PATCH /pedidos/:id/envio` | Implementado para registrar transportadora, guia y flete; requiere `011`. La politica de cobro de flete sigue pendiente. |
| `GET /reportes/pedidos` | Implementado en codigo; el alcance de metricas completas depende de datos y migraciones. |

### Spec 010 — Creditos y abonos

| Metodo y ruta | Estado actual |
|---|---|
| `GET /creditos` | Implementado; alcance vendedor filtrado por asignacion. Depende de `010` para asignacion. |
| `POST /creditos` | Implementado transaccionalmente; depende de `010` y de resolver TBD-07. |
| `GET /creditos/:id` | Implementado; saldo/relaciones sujetos al esquema migrado. |
| `GET /clientes/me/creditos` | Implementado; depende de `Clientes.Usuario_id` de `010`. |
| `PATCH /creditos/:id/estado` | Implementado; valida que no se finalice con saldo pendiente. |
| `PATCH /creditos/:id/anulacion` | Implementado con motivo; depende de `010`. |
| `GET /creditos/por-vencer` | Implementado como consulta; depende de calendario contractual de `010`. |
| `POST /creditos/:id/recordatorio` | Parcial/bloqueado: responde `503 SERVICIO_CORREO_NO_CONFIGURADO`; no se simula envio. |
| `POST /pedidos/:id/abonos` | Implementado transaccionalmente; valida saldo, metodo y soporte; depende de `006` y `010`. |
| `POST /clientes/me/pedidos/:id/abonos` | Implementado como reporte de abono pendiente; depende del enlace de cliente en `010`. |
| `GET /abonos` | Implementado con filtros y alcance por rol; requiere `010` para estado. |
| `GET /clientes/me/abonos` | Implementado; depende del enlace cliente-cuenta. |
| `GET /abonos/:id` | Implementado; detalle con relaciones del esquema migrado. |
| `PATCH /abonos/:id/verificacion` | Implementado transaccionalmente; aprobacion/rechazo con control de saldo. |
| `PATCH /abonos/:id/anulacion` | Implementado transaccionalmente con motivo y ajuste de saldos. |
| `GET /abonos/:id/pdf` | Implementado en codigo; MySQL pendiente. |

### Spec 011 — Ventas

| Metodo y ruta | Estado actual |
|---|---|
| `POST /ventas` | Crea borrador `EN_PROCESO`, aplica margen 20/25 sobre costo y no descuenta inventario hasta confirmar. No calcula IVA por TBD-03/TBD-04. |
| `GET /ventas` | Implementado para datos fisicos y filtros; MySQL pendiente. |
| `PATCH /ventas/:id/confirmacion` | Implementado: exige borrador con productos, revalida stock, descuenta en transaccion y marca venta activa. |
| `GET /ventas/:id/comprobante.pdf` | Pendiente: devuelve `501` por decisiones fiscales TBD-03/TBD-04 y campos ausentes. |
| `POST /ventas/:id/productos` | Implementado en ventas en proceso; agrega unidades, valida disponibilidad y recalcula total. |
| `DELETE /ventas/:id/productos/:idProducto` | Implementado en ventas en proceso; quita línea y recalcula total. |
| `PATCH /ventas/:id/anulacion` | Implementado transaccionalmente con restauracion de existencias; requiere `011` y esquema aplicado. |
| `GET /ventas/:id` | Implementado para cabecera y lineas; MySQL pendiente. |
| `POST /pedidos/:id/venta` | Implementado con bloqueo, prevencion de doble facturacion y validacion de pago completo para pedidos sin credito; MySQL/migraciones pendientes. |
| `GET /reportes/ventas` | Implementado para campos fisicos; campos ausentes responden `501`, y los PDF no son comprobantes fiscales. |

### Spec 012 — Desempeno

| Metodo y ruta | Estado actual |
|---|---|
| `GET /indicadores/ventas-comparativo` | Parcial: agregaciones disponibles; filtro por vendedor responde `501` en codigo y no se habilita solo con la migracion 011. |
| `GET /indicadores/pareto-productos` | Parcial: ventas/PDF disponibles; rotacion historica no calculable y filtro vendedor responde `501` aun despues de la migracion 011. |
| `GET /indicadores/ventas-categoria` | Implementado para datos fisicos; MySQL pendiente. |
| `GET /indicadores/compras-ganancias` | Parcial: totales/stock actual disponibles; ganancia bruta historica y exclusion de compras anuladas no calculables con el esquema actual. |

### Spec 013 — Envio (extension fuera de SRS v1.0)

| Metodo y ruta | Estado actual |
|---|---|
| `GET /envio/geocodificar` | Implementado con Nominatim, cache y timeout; no se ha verificado contra la API real. |
| `GET /envio/cotizar` | Implementado con OpenRouteService; requiere `OPENROUTESERVICE_API_KEY`. Sin clave no se calcula ruta; no hay fallback simulado. No validado en vivo. |
| `GET /envio/cotizaciones` | Implementado; requiere la tabla de migracion `008`. MySQL pendiente. |
| `PATCH /pedidos/:id/envio` | Ruta de Spec 009 para registrar transportadora/guia/flete; no es la ruta que calcula y guarda el historial de cotizacion. |
| `POST /pedidos/:id/cotizacion` | Ruta adicional en codigo: cotiza y asocia al pedido; requiere clave ORS y tabla `CotizacionEnvio`. La tabla de rutas sugeridas en Spec 013 no la enumera. |

La Spec 013 y su plan/tareas contenian afirmaciones incompatibles con el codigo: clave ORS opcional, fallback Haversine, pruebas reales completas y migracion 007 de una carpeta legada. El codigo exige clave, no usa fallback y la migracion oficial es `008_create_cotizaciones_envio.sql`. La documentacion se sincroniza con esos hechos, sin afirmar integracion real comprobada.

## SRS v1.0, otras Specs y rubrica

- Specs 001-008: consultar las secciones correspondientes de [`auditoria-bloqueos-esquema.md`](auditoria-bloqueos-esquema.md); ahi se describen rutas disponibles, brechas del esquema, datos personales, autenticacion, inventario, compras y clientes. Sus antiguos porcentajes de disponibilidad estan retirados por no representar acceptance tests actuales.
- SRS v1.0 y Specs 009-012: la comparacion esta separada arriba para pedidos, cartera, ventas e indicadores. No se infiere que una referencia de las Specs a SRS v2.0 sea requisito del SRS v1.0.
- Rubrica compartida por el solicitante: evaluacion provisional en la seccion inicial. El puntaje final aun depende de evidencia MySQL y de API externa en vivo.
- Pendientes transversales: correo (TBD-02), reglas de credito/mora (TBD-07), fiscalidad y comprobante (TBD-03/TBD-04), flete, evidencias de ejecucion real, y conciliacion de stock reservado.

## Secuencia manual de migraciones

Para una base donde `001` y `002` ya fueron aplicadas, la secuencia DDL propuesta es:

1. `003_create_historialcambios.sql` solo si la tabla no existe. Si ya existe, comparar todas sus columnas/tipos/FK; no asumir que `CREATE TABLE IF NOT EXISTS` la repara. Si existe parcialmente, detener y preparar una reparacion aprobada.
2. `004_add_credito_id_pedidos.sql`
3. `005_add_pedido_id_ventas.sql`
4. `006_add_pedido_id_abonos.sql`
5. `008_create_cotizaciones_envio.sql`
6. `010_add_creditos_abonos_cliente_portal.sql`
7. `011_add_pedido_venta_workflow.sql`

`009_add_id_pedido_cotizaciones_envio.sql` es solo una consulta de validacion; no se ejecuta como migracion DDL. La migracion 008 crea `id_pedido` y su FK una sola vez. No ejecutar `001`/`002`, no mezclar con `database/migraciones/`, no ejecutar SQL ni `schema.sql` destructivo sobre una base existente. Detalles y rollback propuesto en [`../database/PLAN_EJECUCION_MIGRACIONES.md`](../database/PLAN_EJECUCION_MIGRACIONES.md), [`../database/ROLLBACK_MIGRACIONES.md`](../database/ROLLBACK_MIGRACIONES.md) y [`../database/VALIDACIONES_PREVIAS_MIGRACIONES.sql`](../database/VALIDACIONES_PREVIAS_MIGRACIONES.sql).

## Pruebas de integracion MySQL

Se agrego `npm run test:integration` y una prueba de esquema para las migraciones 003-011. Las pruebas MySQL requieren `NODE_ENV=test`, `DB_NAME` con sufijo `_test`, `RUN_DB_INTEGRATION=1` y confirmacion explicita `ALLOW_DB_INTEGRATION=YES`. La suite rechaza otros nombres de base antes de consultar; no se ejecuto durante este cierre.

Pendiente antes de aceptar la entrega: crear/configurar una base desechable de pruebas, aplicar ahi las migraciones aprobadas, correr `npm run test:integration`, corregir cualquier fallo y guardar el resultado/evidencia. La existencia de la suite no equivale a integracion aprobada.

## Preparacion del repositorio

- Coleccion unificada sincronizada con 159 rutas registradas; colecciones modulares de Pedidos, Creditos-Abonos, Ventas y Envio actualizadas para contratos faltantes y estados de configuracion.
- `.env.example` documenta variables externas y la barrera de integracion; las claves no se agregaron.
- README de backend creado con arranque, migraciones y pruebas.
- No se hizo commit, push, tag, stage ni operacion destructiva.

## Criterios de cierre

**Cumplido en esta preparacion:** inventario de rutas contra Postman; ajuste de colecciones; documentacion de la secuencia manual; prueba de esquema de migraciones preparada; proteccion de pruebas MySQL; variables externas documentadas; cambios persistidos en el worktree.

**Pendiente:** ejecucion MySQL en base aislada, verificacion real de migraciones y operaciones, prueba real de Nominatim/ORS con clave, resolver 501/decisiones de Ventas, configurar notificacion automatica de pedidos y completar las brechas de SRS identificadas en Specs 001-008. Por estos bloqueos, no hay declaracion de entrega final.

## Verificacion de la revision inicial (2026-12-03)

- `npm.cmd test`: **215 aprobadas, 0 fallidas, 13 omitidas** (las omitidas requieren MySQL). `npm test` inicialmente no arranco porque PowerShell bloqueo `npm.ps1`; se ejecuto el mismo script con `npm.cmd`.
- Sintaxis: `node --check` paso en todos los archivos JavaScript de `src/`.
- JWT y permisos: los tests unitarios cubren Bearer requerido, firma/subject, expiracion, revocacion, cuentas inactivas y denegacion por rol/permisos. Resultado incluido en la suite anterior; no sustituye pruebas con JWT_SECRET productivo ni MySQL.
- Newman: **14 colecciones parseadas correctamente**, con **287 solicitudes** combinadas y scripts de prueba presentes en las 14. En esta revision no se ejecuto Newman porque el repositorio no contiene un servidor stub y no se configuro backend/token de prueba. La afirmacion historica de ejecucion contra stubs no se pudo reproducir.
- Migraciones 003-011: lectura estatica completada; no se ejecuto ningun archivo SQL. La integracion permanece pendiente de MySQL aislado `_test`.
- OpenRouteService: no se hizo llamada real; sigue pendiente configurar `OPENROUTESERVICE_API_KEY` localmente. No se leyo ni copio el contenido de `.env`.
- Estado de salida: el proyecto sigue **sin aprobar para entrega final** por los bloqueos de integracion, API externa y requisitos/decisiones de negocio descritos arriba.

## Auditoria posterior de Ventas (2026-12-03)

- Se implemento venta directa como borrador `EN_PROCESO`; precios usan el costo de compra y el margen 20% mayorista / 25% detal de `Tipo_Cliente.porcentaje`. Agregar y quitar líneas solo funciona antes de confirmar; la confirmación vuelve a comprobar stock y registra la salida en transacción.
- Se validan clientes activos y márgenes permitidos. La factura de pedidos rechaza pedidos sin crédito con saldo pendiente. Los pedidos nuevos usan la misma regla de margen; las líneas históricas conservan su precio guardado.
- Los abonos de bodega ahora actualizan también el saldo/pago de una venta activa vinculada. Las mutaciones de ventas guardan actor y valores en `HistorialCambios` dentro de la transacción (migración 003 requerida). Reportes e indicadores excluyen borradores de las ventas realizadas.
- Permisos revisados: Administrador y Vendedor pueden crear/listar/ver ventas; anular y exportar reportes requiere Administrador con `Gestionar Ventas`. El Vendedor recibe 403 en esas dos operaciones según pruebas de rutas.
- Pruebas: `npm.cmd test` **228 aprobadas, 0 fallidas, 13 omitidas** (requieren MySQL); conjunto dirigido **62/62 aprobadas**. La suite completa se repitió después de guardar el costo histórico en ventas directas.
- Trazabilidad: añadida matriz de **31/31 RF** del schema con SRS/Specs en [`trazabilidad-rf.md`](trazabilidad-rf.md). Relación no equivale a aceptación.
- La nota anterior sobre una duplicidad entre las migraciones 005 y 011 era incorrecta: 011 no crea una columna de relación a pedidos. Ver la auditoría técnica al final de este documento.
- Preguntas de negocio pendientes (cliente mostrador, evidencia de transferencia, reembolso al anular y régimen/IVA/comprobante) quedaron documentadas en [`ventas.md`](ventas.md). El comprobante PDF continúa explícitamente bloqueado con 501 por TBD-03/TBD-04.
- MySQL, datos reales, esquema, claves/API externa y GitHub no se tocaron.

## Auditoría final estática y pruebas (2026-12-03)

- Migraciones 005/011: 005 crea la columna física `Ventas.pedido_id` con FK a `Pedidos.id` y restricción UNIQUE. La migración 011 no crea `Ventas.id_pedido`; añade datos de vendedor/anulación y flujo de pedidos. La Spec 011 usaba `id_pedido` en el modelo lógico y la API también expone ese nombre. Se alineó la tabla de la Spec con el campo físico y se documentó el alias API; no se duplicó ni renombró la relación.
- Se detectó además que el código persiste `Detalle_Venta.costo_unitario`, pero ninguna migración oficial lo agregaba. Se incluyó como columna nullable `DECIMAL(12,2)` en la migración 011 y en su reversa comentada, para ventas directas y datos históricos. No se ejecutó SQL ni se aplicó migración. Facturar pedidos conserva el costo en NULL porque `Detalle_pedido` no conserva un costo histórico.
- `npm.cmd test`: **228 aprobadas, 0 fallidas, 13 omitidas** (241 casos). Las omitidas requieren MySQL; la integración no se habilitó.
- `node --check`: **162 archivos JavaScript de `src/` aprobados**, 0 errores de sintaxis.
- Colecciones Postman: 14 archivos JSON válidos (13 módulos y 1 colección unificada), 287 solicitudes; cero métodos, URLs o cuerpos JSON inválidos tras sustituir variables por valores de verificación. Las 14 colecciones tienen scripts de prueba. La colección unificada coincide con las **159 rutas/métodos** declarados en `src/routes/`, sin faltantes ni extras. Los 14 casos sin Bearer son salud, login/registro/recuperación, acceso a catálogo o pruebas explícitas sin token. Newman está instalado, pero no se ejecutó porque no se identificó un backend aislado configurado; las colecciones incluyen escrituras.
- Trazabilidad: la matriz tiene 31 de 31 RF del schema y el SRS v1.0 tiene 31 requisitos funcionales; todos siguen como parciales porque quedan brechas de esquema, dependencias o aceptación. La relación documental no es evidencia de aceptación. El SRS v2.0 citado por varias Specs no está en el repositorio. RF-18/19 (devoluciones/reingreso) no tienen Spec SDD correspondiente.
- Auditoría spec-kit: hay **59 tareas sin marcar** de 206 en los `tasks.md` de Specs 001-013 (147 marcadas como completadas); el detalle por Spec está en cada archivo. No se infiere que una casilla marcada equivalga a validación de integración.
- Documentación/configuración: README de raíz y README de backend incluyen instalación, arranque, Postman y pruebas. `.env.example` documenta DB, JWT y servicios externos con placeholders y ahora usa `DB_NAME=almacen_dev` como opción local; no se leyó ni cambió `.env`.
- No se usó MySQL, `.env`, datos reales, claves externas ni GitHub. El esquema desplegado no se tocó; solo se preparó un cambio a la migración pendiente 011.

## Estado funcional final por evidencia

| Estado | Funcionalidades y evidencia disponible |
|---|---|
| **Implementadas y probadas localmente** | JWT/Bearer, expiración y denegación de accesos con pruebas unitarias/de rutas; venta directa en borrador, márgenes 20/25%, edición y confirmación con inventario simulado; reglas de margen de pedidos, bloqueo de pedido sin crédito y sincronización de abonos con venta; exportaciones PDF/XLSX con fixtures y límites de tamaño. La suite suma 228 aprobadas. Estas pruebas no sustituyen MySQL. |
| **Implementadas, sin prueba de integración** | Consultas y operaciones CRUD de roles, usuarios, catálogo, clientes, compras, pedidos, créditos, abonos, ventas, devoluciones y módulos auxiliares sobre las columnas físicas que existen. La colección cubre rutas en formato; 13 casos que requieren MySQL se omitieron. No se verificó persistencia, claves foráneas, bloqueo concurrente ni secuencia de migraciones en una base. |
| **Parciales** | Operaciones bloqueadas por campos ausentes/501; jerarquía e historial de categorías; atributos ampliados de usuarios, clientes y proveedores; recuperación de cuenta/correo; anulación y cartera con decisiones abiertas; IVA y comprobante fiscal de ventas; costo histórico al facturar pedidos; reportes de indicadores sin filtro de vendedor/existencia promedio/costo histórico; RF-18 con CRUD sin reglas aprobadas; Spec 013 sin prueba externa real. |
| **Pendientes de implementación o evidencia** | RF-19: reingreso por devolución no encontrado en el flujo; pruebas de integración MySQL y aprobación/aplicación de migraciones por el responsable; conciliación de reservas históricas; comprobante fiscal; transporte de correo; llamadas reales a Nominatim/ORS con clave; decisiones de negocio del documento enlazado abajo. |

La clasificación detallada de las 59 tareas está en
[`CLASIFICACION_TAREAS_ABIERTAS.md`](CLASIFICACION_TAREAS_ABIERTAS.md): 26
críticas, 21 importantes y 12 mejoras/extensiones diferibles con exclusión de
alcance aprobada. Las
decisiones y preguntas abiertas están en
[`PENDIENTES_DECISIONES_NEGOCIO.md`](PENDIENTES_DECISIONES_NEGOCIO.md). Las
referencias históricas a v2.0 se auditan en
[`AUDITORIA_REFERENCIAS_SRS.md`](AUDITORIA_REFERENCIAS_SRS.md). No se creó una
Spec implementable para RF-18/RF-19 porque el SRS v1.0 no define sus reglas de
negocio; no se usó RF-PED-03 como sustituto.

## Validación final del backend (2026-12-03, 23:49 America/Bogota)

- `npm.cmd test`: **241 pruebas; 228 aprobadas, 0 fallidas y 13 omitidas**. Las omitidas requieren MySQL; no se habilitó integración.
- `node --check`: **240 archivos JavaScript** de `src/` y `tests/`, todos aprobados.
- Imports locales: **459 referencias relativas revisadas; 0 rutas faltantes**.
- Postman: **14 colecciones JSON válidas, 287 solicitudes**. Newman ejecutado contra el backend real sobre `almacen_test`: 287 solicitudes y 289 aserciones, 0 fallos, sin HTTP 500 ni conexiones `undefined`.
- Prueba HTTP aislada: la app Express escuchó en loopback/puerto efímero. `GET /api/v1/health` respondió **503 `BASE_DATOS_NO_DISPONIBLE`** porque el pool apuntó a `127.0.0.1:1`, previamente verificado cerrado. Además, `src/server.js` ejecutado con el mismo sondeo terminó con código 1 antes de escuchar, ya que exige conectar MySQL al inicio. No se conectó a una base real ni se usó la configuración guardada.
- `.env` no se modificó; las variables de conexión de la prueba se fijaron en el proceso a valores de sondeo y no se imprimieron secretos.
- El alcance de la entrega y los bloqueos vigentes se detallan en [`INFORME_FINAL_VALIDACION.md`](INFORME_FINAL_VALIDACION.md). La integración MySQL se verificó sobre `almacen_test` (13/13 pruebas de integración aprobadas); la base `almacen` no se conectó ni se modificó.
# Validación de cierre adicional (2026-12-04)

| Comprobación | Resultado real |
|---|---|
| `npm.cmd test` | 241 pruebas: **228 aprobadas, 0 fallidas y 13 omitidas**; las omitidas requieren MySQL. Duración reportada: 88.6 s. |
| `node --check` | **240 archivos JavaScript** del proyecto fuera de `node_modules`; 0 errores de sintaxis. |
| Colecciones Postman | **14/14 JSON válidos**, 287 solicitudes. Newman ejecutado contra el backend real sobre `almacen_test` con token de pruebas: 287 solicitudes y 289 aserciones, 0 fallos. |
| Integración MySQL | `npm run test:integration` ejecutado contra `almacen_test` (`NODE_ENV=test`, `RUN_DB_INTEGRATION=1`, `ALLOW_DB_INTEGRATION=YES`, `DB_USER=backend_test_user`): **13/13 aprobadas, 0 fallidas**. Puerto 3306 responde; `almacen` no se conectó ni se modificó. |
| API externa y correo | Sin llamadas reales. La cotización requiere `OPENROUTESERVICE_API_KEY`; los recordatorios de correo informan explícitamente que no hay transporte configurado. Las pruebas unitarias cubren estas condiciones sin enviar correo ni llamar a ORS. |
| Base original `almacen` | No se conectó ni se ejecutaron SQL/migraciones; no se modificó durante esta validación. |

Esta ejecución valida las pruebas de integración MySQL sobre `almacen_test` (13/13) y Newman (0 fallos); siguen pendientes las decisiones de negocio ya enumeradas en la matriz y la aplicación autorizada de las migraciones pendientes a desarrollo/producción. Ver [`INFORME_FINAL_VALIDACION.md`](INFORME_FINAL_VALIDACION.md) para el alcance, omisiones y bloqueos exactos.


## Validación MySQL de pruebas y suite (2026-12-04)

- La conexión de integración se configuró únicamente desde `backend/.env.test` y se verificó contra `DATABASE()=almacen_test`, `CURRENT_USER()=backend_test_user@localhost` y MariaDB 10.4.32. `almacen` no fue seleccionada ni recibió escrituras.
- Preparación ya realizada en `almacen_test`: bootstrap y seed de prueba adaptados (`database/test/01_bootstrap.sql`, `database/test/02_seed.sql`) y migraciones 001–006, 008, 010 y 011; la 009 ejecuta una comprobación de solo lectura. No se usaron los `schema.sql`/`seed.sql` originales ni se ejecutó preparación o SQL durante las últimas corridas de pruebas.
- `npm.cmd run test:integration -- --test-force-exit`: **13 pruebas, 13 aprobadas, 0 fallidas, 0 omitidas**. Pasan acceso, categorías, clientes, compras, créditos/abonos, indicadores, verificación del esquema 003–011, pedidos, productos, proveedores, usuarios y ventas (incluida roles con `PATCH /roles/:id/estado`, respuesta 200).
- `npm.cmd test` con `NODE_ENV=test` y las pruebas MySQL deshabilitadas: **241 pruebas, 228 aprobadas, 0 fallidas, 13 omitidas** (las 13 requieren ejecución de integración y se ejecutaron por separado).
- `node --check`: **241 archivos JavaScript** fuera de `node_modules` y `.git`; 0 errores.
- Corrección de pruebas: la consulta de acceso usa la cuenta que realmente siembra el bootstrap; la verificación de migraciones normaliza nombres de tabla/columna para la configuración case-insensitive de MariaDB; la prueba de roles ya no filtra por columnas `estado` inexistentes en `ROL`/`Permisos`. El script de preparación se renombró a `scripts/prepare-almacen-db.js` para que Node no lo auto-descubra como prueba.
- La ruta `PATCH /roles/:id/estado` está registrada en `src/routes/roles.routes.js` y las columnas `estado` existen en `rol`/`permisos` de `almacen_test` (migración `012_roles_permisos_estado.sql`, ya aplicada al entorno de prueba). La migración 012 queda pendiente para despliegue a desarrollo/producción: requiere respaldo, validaciones previas y aprobación del responsable de la base; no se ejecuta SQL sobre una base existente sin esa aprobación.
- Una corrida combinada preliminar con `--test-force-exit` contó **243 pruebas: 240 aprobadas y 3 fallidas**; incluyó el falso descubrimiento del script de preparación y un fallo de handle de Windows al forzar el cierre. Tras aislar el script y ejecutar `npm.cmd test` sin forzar la salida, la suite unitaria pasó con los resultados arriba. La prueba de rutas de acceso, aislada, también pasó.

## Validación definitiva de HU-06 en entorno aislado (2026-12-04)

- Se implementó la ruta `PATCH /api/v1/roles/:id/estado` y se agregó la migración aditiva 012 para columnas de estado en `ROL` y `Permisos`, con existentes activos por default y sin alterar FKs.
- Verificación de conexión anterior al DDL: `DATABASE()=almacen_test`, `CURRENT_USER()=backend_test_user@localhost`, MariaDB 10.4.32. Aplicadas 2 sentencias ALTER únicamente a esas tablas.
- Lectura posterior: `ROL`: 3 activos; `Permisos`: 6 activos; Administrador, Cliente y Vendedor activos; 0 roles temporales de integración residuales. `almacen` no se conectó ni se modificó.
- `node --test tests/roles.integration.test.js`: 1 aprobada, 0 fallidas, 0 omitidas.
- `npm.cmd run test:integration -- --test-force-exit`: 13 aprobadas, 0 fallidas, 0 omitidas.
- `npm.cmd test`: 243 pruebas; 230 aprobadas, 0 fallidas, 13 omitidas porque son integraciones y ya se ejecutaron aparte.
- `node --check`: 241 archivos JavaScript fuera de `node_modules`/`.git`; 0 errores.
- Casos nuevos de unidad: cambio de estado e historial; rechazo para roles base y roles con usuarios activos. La prueba de rutas cubre 200, 409 y 422.

HU-06/RF-ROL-09 y RF-ROL-10 queda implementado y probado en `almacen_test`. Esto no significa que la migración se haya aplicado a producción/desarrollo: para ese despliegue se debe aplicar 012 en una ventana autorizada y volver a ejecutar pruebas sobre ese entorno aislado.

## Revalidación final después del endurecimiento transaccional (2026-12-04)

- La asignación de rol al crear o cambiar usuarios ahora valida y bloquea el rol activo dentro de la misma transacción que escribe el usuario. Así, la inactivación y una asignación concurrente se serializan sobre la fila `ROL`; no puede quedar un usuario activo asignado después de inactivar ese rol.
- Pruebas dirigidas de roles y usuarios: **37/37 aprobadas**.
- Reejecución final de `npm.cmd run test:integration -- --test-force-exit`: **13/13 aprobadas, 0 fallidas, 0 omitidas**.
- Reejecución final de `npm.cmd test`: **244 pruebas; 231 aprobadas, 0 fallidas, 13 omitidas**. Las 13 son las pruebas MySQL, ejecutadas por separado.
- `node --check`: **241 archivos JavaScript, 0 errores**.
- La inspección final de `almacen_test` verificó la identidad permitida, los 3 roles base y 6 permisos activos, y 0 roles temporales residuales. No se conectó a `almacen`.
- Colección Postman de roles: JSON válido, 12 solicitudes, con scripts HU-01/HU-06 y variable aislada `rolEstadoId` para que HU-07 limpie el rol creado. Nueva aserción agregada a HU-01 (estado 201, sobre y `id_rol`). Newman ejecutado: 12 solicitudes, 14 aserciones, 0 fallos.
