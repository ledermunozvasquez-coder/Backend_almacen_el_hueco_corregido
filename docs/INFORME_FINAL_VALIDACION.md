# Informe final de validación

**Fecha y hora:** 2026-12-03 23:49:47 America/Bogota (2026-12-04 04:49:47 UTC)

## Pruebas ejecutadas

| Comprobación | Resultado |
|---|---|
| `npm.cmd test` | 241 pruebas: **228 aprobadas, 0 fallidas, 13 omitidas**. Duración reportada: 85.9 s. |
| `node --check` | **240 archivos JavaScript** de `src/` y `tests/`; 0 errores de sintaxis. |
| Resolución estática de imports locales | **459 imports relativos** comprobados; 0 referencias faltantes. |
| Colecciones Postman | **14/14 JSON válidos**, 287 solicitudes parseadas; sin Newman. |

Las 13 omitidas son pruebas que requieren MySQL. No se activó la suite de
integración y no se ejecutaron consultas ni migraciones.

## Inicio HTTP y salud

El servicio principal `src/server.js` comprueba MySQL antes de llamar a
`app.listen`. Lo ejecuté solo con variables de sondeo seguras: terminó con
código 1 antes de escuchar porque la conexión al destino local cerrado falló.
No lo inicié con la configuración existente, porque eso podría contactar la
base configurada.

Para una comprobación aislada, fijé en el proceso de prueba valores temporales
de base de datos a `127.0.0.1:1` y una base/usuario ficticios; verifiqué antes
que ese puerto loopback estuviera cerrado. Levanté `src/config/app.js` en un
puerto efímero y solicité `GET /api/v1/health`. La app escuchó y respondió
**503 `BASE_DATOS_NO_DISPONIBLE`**, como se espera sin base conectada. Esto
comprueba la ruta HTTP y su manejo de indisponibilidad, no la integración real
ni el arranque completo de `src/server.js`.

No se ejecutó Newman: no se identificó un servidor API de pruebas aislado con
token configurado. Las colecciones contienen operaciones de escritura. No se
modificó `.env`; las variables del sondeo se fijaron solo dentro del proceso y
no se imprimieron valores secretos.

## Bloqueos pendientes

- Falta configurar una base desechable `_test`, aprobar/aplicar migraciones en
  ella y ejecutar `npm run test:integration`.
- La ruta de salud depende de MySQL; sin él responde 503 y el entrypoint espera
  la conexión antes de empezar a escuchar.
- No se probaron las colecciones con Newman contra un entorno aislado.
- Continúan las decisiones de negocio y brechas funcionales listadas en
  [`PENDIENTES_DECISIONES_NEGOCIO.md`](PENDIENTES_DECISIONES_NEGOCIO.md) y
  [`estado-entrega.md`](estado-entrega.md), incluido IVA/comprobante, reglas de
  devoluciones/reingreso y costos históricos de pedidos.
- ORS/correo no tuvieron validación real de sus proveedores externos.

## Alcance que se puede entregar

Se puede entregar el código con la suite unitaria aprobada, sintaxis/imports
verificados, las colecciones en formato válido y la documentación actualizada.
Debe presentarse como **validado localmente a nivel unitario y estático, no
integrado con MySQL ni listo para producción**. El 503 de salud refleja que
esta validación no usó una base; no es aprobación de integración.

No se conectó a MySQL, no se ejecutó SQL ni migraciones, no se modificaron datos
ni secretos, no se ejecutó Newman y no se realizaron operaciones Git ni
publicaciones.
# Validación final adicional — 2026-12-04

**Fecha:** 2026-12-04 (America/Bogota). Validación local realizada en esta
sesión. No se leyó ni modificó `.env`.

## Resultados ejecutados

| Comprobación | Resultado |
|---|---|
| `npm.cmd test` | Exit code 0; 241 pruebas, **228 aprobadas, 0 fallidas, 13 omitidas**, 88.6 s. Las omitidas requieren base MySQL. |
| `node --check` | **240 archivos JavaScript** del proyecto fuera de `node_modules`; 0 errores de sintaxis. |
| JSON Postman | **14 colecciones válidas** (13 por módulo más la colección unificada), con **287 solicitudes** parseadas; ninguna falla de formato o estructura base. |
| Newman | Newman **6.2.3 está instalado localmente**, pero no se ejecutó: no se configuró un servidor aislado con usuario/token temporal. Las 14 colecciones realizan operaciones de escritura, por lo que no se enviaron solicitudes. |

Estado por colección Newman (todas omitidas; no hubo solicitudes aprobadas ni
fallidas porque no se enviaron): acceso, categorías, clientes, compras,
créditos-abonos, envío, indicadores, pedidos, productos, proveedores,
roles-permisos, usuarios, ventas y colección unificada.

## Pruebas omitidas y bloqueos

- No fue posible ejecutar integración contra una base preparada: no se pudo
  demostrar que la cuenta sea exclusiva de pruebas, que el servidor sea local y
  que el destino sea exactamente `almacen_test`. **Actualización:** el comando sí se
  ejecutó con `RUN_DB_INTEGRATION=0`, `ALLOW_DB_INTEGRATION=NO`, `DB_HOST=127.0.0.1`,
  `DB_PORT=1` y `DB_NAME=almacen_test`: 13 omitidas, 0 aprobadas y 0 fallidas.
  Esta ejecución segura solo comprobó el gating; no fue una integración real.
  No se usó la configuración de `.env` para conectarse.
- La comprobación local encontró **ningún listener en 3306**, servicio Windows
  MySQL/MariaDB ni ejecutables `mysql`, `mysqld` o `mariadb` disponibles. Por
  ello `almacen_test` no se creó y no hay migraciones aplicadas. Tampoco hay
  Docker disponible para levantar una instancia local aislada.
- No se aplicó ninguna migración. La preparación documental anterior detectó
  que `schema.sql` original elimina/selecciona `almacen` y que `seed.sql`
  también selecciona `almacen`; ambos siguen prohibidos para bootstrap de test.
  Hace falta un bootstrap/seed revisado y dirigido exclusivamente a
  `almacen_test` antes de configurar el entorno.
- No se hicieron pruebas reales de OpenRouteService: requieren una clave de
  prueba válida para `OPENROUTESERVICE_API_KEY`. Las pruebas unitarias cubren
  comportamiento simulado y ausencia de clave. No se enviaron correos; el
  transporte no está configurado y la prueba unitaria verifica el error
  explícito.
- No se modificó código funcional ni se corrigieron comportamientos durante
  esta validación. Los RF pendientes y decisiones de negocio permanecen como
  se detallan en [`trazabilidad-rf.md`](trazabilidad-rf.md) y
  [`PENDIENTES_DECISIONES_NEGOCIO.md`](PENDIENTES_DECISIONES_NEGOCIO.md).

## Seguridad y alcance entregable

No hubo conexión MySQL, SQL, migraciones ni cambios de datos. La base original
`almacen` no fue contactada ni modificada por esta sesión. No se leyeron,
mostraron ni editaron secretos. No se realizaron operaciones Git.

El código tiene evidencia de suite unitaria (228 aprobadas), sintaxis y
estructura JSON de las colecciones según las comprobaciones locales. No puede
declararse integración completa: faltan las 13 comprobaciones de integración,
las ejecuciones Newman y la validación real de proveedores externos.

## Revisión de integración solicitada — MariaDB 10.4.32

**Fecha:** 2026-12-04 (America/Bogota). Esta actualización no ejecutó SQL ni
conectó a MySQL. No se leyó ni modificó `.env`.

| Validación | Resultado |
|---|---|
| `npm.cmd test` | Exit code 0: 241 pruebas, **228 aprobadas, 0 fallidas, 13 omitidas** (requieren MySQL). Duración: 119.3 s. |
| `node --check` | **240** archivos JavaScript, 0 errores. |
| Colecciones | **14/14 JSON válidos**, Newman 6.2.3 disponible; no se enviaron solicitudes por falta de servidor API conectado a la base verificada. |
| MySQL local | El entorno de ejecución no detectó listener en 127.0.0.1:3306; no existen `.env.test` ni `.env.test.local`. No hubo conexión ni migraciones. |

### Compatibilidad SQL y bloqueo

La secuencia documentada para un esquema limpio es: bootstrap base aislado;
001, 002; 003 (solo si no existe); 004, 005, 006, 008; 009 es verificación de
solo lectura; 010; 011. La guía del repositorio marca 001/002 como ya aplicadas
en una base previa, por lo que en `almacen_test` se deben inspeccionar antes de
decidir si corresponden. No hay migración oficial 007.

La sintaxis usada por 001–009 y 011 es compatible en principio con MariaDB
10.4.32, sujeto a las tablas, tipos, índices y precondiciones existentes. En
10.4.32 el tipo `JSON` funciona como alias de `LONGTEXT` con validación
`JSON_VALID`; las restricciones `CHECK` también están soportadas.

**No ejecutar la migración 010 todavía.** El esquema base declara
`Abonos.Credito_id INT NOT NULL` y crea `fk_abono_credito`; 010 intenta cambiar
esa columna a nullable con `MODIFY COLUMN` sin quitar/recrear la FK. MariaDB
documenta el error 1832 para cambiar una columna usada por una clave foránea
([referencia oficial](https://mariadb.com/docs/server/reference/error-codes/mariadb-error-codes-1800-to-1899/e1832)).
La migración requiere revisión y corrección explícita antes de ejecutarla. No
se modificó el archivo.

El bootstrap original `schema.sql` ejecuta `DROP DATABASE almacen` y `USE
almacen`; queda prohibido para esta tarea. `seed.sql` también ejecuta `USE
almacen` y los INSERT de pedidos incluyen columnas de importes que no están en
el esquema base ni en las migraciones oficiales. No se crearon copias ni se
ejecutaron estos archivos; hace falta preparar y revisar un bootstrap y seed
test-only antes de cargar datos.

**Bloqueo de ejecución:** aunque el usuario confirmó MariaDB en `127.0.0.1:3306`
y `backend_test_user`, este entorno no ve el listener ni una configuración
privada de pruebas. Se solicitó iniciar/reenviar el servidor y crear
`backend/.env.test` con destino y usuario de test. No se solicitó ni imprimió
una contraseña. La base `almacen` no se conectó ni modificó.


## Revalidación posterior (2026-12-04)

Esta sección sustituye el estado de ejecución descrito en los párrafos anteriores: el entorno privado quedó disponible y se verificó la identidad de `almacen_test` antes de habilitar integración. No se conectó ni escribió en `almacen`.

- Base de prueba: MariaDB 10.4.32 en loopback, esquema `almacen_test`, cuenta `backend_test_user`; el contenido confidencial de `.env.test` no se imprime.
- Migraciones sobre `almacen_test`: bootstrap y seed exclusivos de prueba; 001–006, 008, 010 y 011 aplicadas por el preparador protegido. 007 no existe y 009 solo verifica metadatos. No se ejecutaron durante esta revalidación.
- Integración (`npm.cmd run test:integration -- --test-force-exit`): 12 aprobadas, 1 fallida, 0 omitidas. El fallo real es HU-06 de Spec 001: `PATCH /api/v1/roles/:id/estado` responde 404. La Spec y la documentación lo describen; falta registrar la ruta y el esquema probado no tiene columnas de estado en `ROL`/`Permisos`. Se detuvo ahí, sin modificar el esquema.
- Suite unitaria (`npm.cmd test`, con `RUN_DB_INTEGRATION` deshabilitado): 228 aprobadas, 0 fallidas, 13 omitidas (integraciones, ejecutadas separadamente).
- Sintaxis: `node --check` en 241 archivos JavaScript fuera de `node_modules` y `.git`: 0 errores.
- La prueba de acceso fue alineada con el usuario de fixture; el chequeo del esquema normaliza identificadores por configuración de MariaDB; el chequeo de roles dejó de referirse a campos inexistentes. `scripts/prepare-almacen-db.js` es el nombre actual del script de preparación.

La aplicación de campos de estado para roles requiere decidir y aprobar una migración compatible; no debe reportarse el backend como completamente integrado hasta resolverlo y repetir esa prueba.

## Actualización de cierre: HU-06 (2026-12-04)

El endpoint faltante se implementó y validó contra la base aislada `almacen_test`. Se agregó `database/migrations/012_roles_permisos_estado.sql`, dos ALTER aditivos para estado en roles y permisos, con default activo. La conexión confirmó el destino/usuario permitidos antes de cada sentencia; no se alteraron datos ni FKs preexistentes. La tabla de auditoría ya disponible por migración 003 se reutiliza.

Resultados finales: prueba de integración de roles **1/1**; integración general **13/13**; `npm.cmd test` **230 aprobadas, 0 fallidas, 13 omitidas**; `node --check` **241/241**. Las 13 pruebas omitidas de `npm.cmd test` se ejecutaron como integración aparte. La lectura de verificación mostró 3 roles base activos, 6 permisos activos y ningún rol temporal de prueba remanente.

El único paso de despliegue pendiente para HU-06 es aplicar la migración aprobada a la base del entorno que corresponda; no se usó ni modificó la base original `almacen`.

### Última reejecución (2026-12-04)

Después de hacer transaccional la validación/asignación de roles al crear o cambiar usuarios, se obtuvo: integración 13/13 aprobadas; `npm.cmd test` 244 totales (231 aprobadas, 0 fallidas, 13 omitidas por ser integraciones ya ejecutadas aparte); `node --check` en 241 JS, 0 errores. La lectura final se limitó a `almacen_test`; confirmó los tres roles base activos y ausencia de roles temporales de integración. `almacen` no fue conectada ni modificada.
