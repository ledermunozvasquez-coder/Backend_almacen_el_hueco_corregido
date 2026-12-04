# Preparación segura de MySQL para pruebas

**Estado:** preparación documental solamente. No se leyó `.env`, no se abrió
conexión MySQL, no se creó ninguna base, no se ejecutó SQL/migración y no se
ejecutaron pruebas de integración.

## Configuración que usa el backend

`src/config/entorno.js` carga `.env` mediante dotenv y obtiene la conexión de
estas variables:

| Variable | Requerida para conectarse | Uso |
|---|---:|---|
| `DB_HOST` | Sí | Servidor MySQL. Debe ser el host de la instancia local de pruebas. |
| `DB_PORT` | Sí | Puerto MySQL de esa instancia, normalmente 3306. |
| `DB_USER` | Sí | Usuario dedicado únicamente a `almacen_test`. |
| `DB_PASSWORD` | Sí, puede ser vacío solo si la cuenta lo permite | Clave del usuario de pruebas; no guardar en este documento. |
| `DB_NAME` | Sí | Debe ser exactamente `almacen_test` para esta preparación. |
| `DB_CONNECTION_LIMIT` | No | Límite del pool; para integración basta 1. |
| `NODE_ENV` | Sí para activar la barrera | Debe ser exactamente `test`. |
| `RUN_DB_INTEGRATION` | Sí para ejecutar los casos | Debe ser exactamente `1`; con otro valor los casos se omiten. |
| `ALLOW_DB_INTEGRATION` | Sí para superar la barrera | Debe ser exactamente `YES`. |

`PORT`, `JWT_SECRET` y las claves de servicios externos no son necesarias para
estas pruebas de repositorios. No uses los valores predeterminados: el backend
tiene como nombre predeterminado `almacen` y `.env.example` es una plantilla de
desarrollo, no una configuración de pruebas.

El proceso de configuración carga `.env`; en PowerShell define **todas** las
variables DB y de habilitación antes de ejecutar npm. dotenv no reemplaza por
defecto valores ya definidos en el entorno del proceso. Este documento no lee
ni requiere copiar el contenido de `.env`.

## Barreras existentes y sus límites

Los 13 archivos `*.integration.test.js` omiten sus casos salvo que
`RUN_DB_INTEGRATION=1`. Cuando se habilitan, llaman a
`tests/helpers/integration-database.js`, que exige:

1. `NODE_ENV=test`.
2. Que `DB_NAME`, sin distinguir mayúsculas, termine en `_test`.
3. `ALLOW_DB_INTEGRATION=YES`.

Si falla una condición, las pruebas abortan antes de consultar. `npm run
test:integration` **no aplica migraciones**: consulta el esquema/datos que ya
existan.

La protección no comprueba que el nombre sea exactamente `almacen_test`, ni
valida `DB_HOST`, puerto, usuario o permisos. Un servidor remoto o una base
llamada `produccion_test` también pasarían la comprobación del sufijo. Por eso
esta barrera por sí sola no demuestra aislamiento. Para reducir el riesgo:

- usa una instancia MySQL local/desechable, `DB_HOST=127.0.0.1` y el puerto que
  hayas verificado en Workbench;
- crea una cuenta separada, por ejemplo `almacen_test_runner`, limitada al
  esquema `almacen_test`; no reutilices usuarios ni claves de producción o
  desarrollo;
- inspecciona el destino y `DB_NAME` en la misma consola donde se ejecutará npm;
- la cuenta de ejecución debe tener solo lectura. La inspección estática de los
  13 archivos no encontró DML/DDL literal; las pruebas verifican consultas. La
  aplicación de migraciones requiere una cuenta administrativa separada y se
  hace manualmente, no con el comando de pruebas.

## Bloqueo del esquema base

La secuencia de migraciones presupone que ya existen las tablas base, pero los
archivos base no son seguros para ejecutar directamente en una base nueva:

- `database/schema.sql` comienza con `DROP DATABASE IF EXISTS almacen` y luego
  crea/selecciona `almacen`. **No lo ejecutes tal cual**: podría borrar la base
  de desarrollo llamada `almacen`.
- `database/seed.sql` selecciona `USE almacen` y contiene datos adicionales.
  **No lo ejecutes tal cual** en Workbench. Además, sus columnas de pedidos
  deben cotejarse con `schema.sql` y las migraciones oficiales; no se ha
  acreditado que el seed actual pueda cargarse en una base limpia siguiendo
  únicamente esa secuencia.
- `database/migraciones/` es una secuencia antigua alternativa; no mezclarla
  con `database/migrations/`.

Antes de poblar `almacen_test` hace falta que el responsable revise y autorice
una copia de bootstrap/seed exclusiva de pruebas, que seleccione solo
`almacen_test`, elimine cualquier `DROP DATABASE` a otro nombre y sea compatible
con las migraciones oficiales. Hasta resolverlo, se puede preparar la cuenta y
el esquema vacío en la etapa autorizada, pero **no se debe ejecutar ningún
archivo SQL existente** ni lanzar las pruebas: fallarían por falta de tablas o
datos.

## Orden de migraciones para una base de pruebas nueva

El plan de migraciones del proyecto dice que 001/002 ya fueron aplicadas en la
base existente; eso no se traslada automáticamente a una base recién creada.
El `schema.sql` actual no incluye `Pedidos.metodo_pago` ni el índice único de
`Detalle_pedido`, por lo que, sobre un bootstrap limpio compatible, la secuencia
propuesta es:

1. `001_add_metodo_pago_pedidos.sql`.
2. `002_add_unique_detalle_pedido_producto.sql` (verificar su precondición de
   no duplicados antes de aplicarla).
3. `003_create_historialcambios.sql`, solo si la tabla no existe; si existe,
   comparar columnas y FK y detenerse ante una estructura parcial.
4. `004_add_credito_id_pedidos.sql`.
5. `005_add_pedido_id_ventas.sql`.
6. `006_add_pedido_id_abonos.sql`.
7. `008_create_cotizaciones_envio.sql`.
8. `010_add_creditos_abonos_cliente_portal.sql`.
9. `011_add_pedido_venta_workflow.sql`.

`009_add_id_pedido_cotizaciones_envio.sql` es una consulta de verificación, no
una migración DDL; se revisa solo después de 008. No existe migración oficial
007. Revisa precondiciones y cambios en
[`../database/PLAN_EJECUCION_MIGRACIONES.md`](../database/PLAN_EJECUCION_MIGRACIONES.md)
y [`../database/CAMBIOS.md`](../database/CAMBIOS.md). **Este orden no se ha
ejecutado ni validado en `almacen_test`.**

## Comando exacto (PowerShell; solo después de aprobar el bootstrap)

Ejecutar desde la carpeta `Backend/backend` cuando Workbench confirme que la
base contiene el bootstrap, seed compatible y migraciones aprobadas. El prompt
de clave no muestra la contraseña ni la incluye en el comando guardado:

```powershell
$env:NODE_ENV = 'test'
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '3306'
$env:DB_USER = 'almacen_test_runner'
$env:DB_NAME = 'almacen_test'
$env:DB_CONNECTION_LIMIT = '1'
$env:RUN_DB_INTEGRATION = '1'
$env:ALLOW_DB_INTEGRATION = 'YES'

$securePassword = Read-Host -Prompt 'Clave del usuario exclusivo de almacen_test' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}

try {
    npm.cmd run test:integration
    if ($LASTEXITCODE -ne 0) { throw 'Fallaron las pruebas de integración.' }
} finally {
    $names = @('NODE_ENV','DB_HOST','DB_PORT','DB_USER','DB_PASSWORD','DB_NAME',
        'DB_CONNECTION_LIMIT','RUN_DB_INTEGRATION','ALLOW_DB_INTEGRATION')
    foreach ($name in $names) {
        Remove-Item "Env:$($name)" -ErrorAction SilentlyContinue
    }
    $securePassword.Dispose()
}
```

No ejecutes el comando hasta que la revisión del bootstrap descrita arriba esté
resuelta y hayas confirmado el host local y `DB_NAME=almacen_test`.

## Pasos en MySQL Workbench (para la próxima etapa autorizada)

1. Selecciona o configura una conexión **local desechable** (`127.0.0.1`, puerto
   de pruebas); no uses una conexión guardada de producción/desarrollo ni
   guardes sus credenciales en esta configuración.
2. En **Schemas → Create Schema**, crea `almacen_test` con
   `utf8mb4_unicode_ci` (como el esquema base). No crees ni borres otra base.
3. En **Administration → Users and Privileges**, prepara la cuenta exclusiva
   `almacen_test_runner` con host local y acceso solo a `almacen_test`. Otorga
   lectura para el proceso Node. Conserva una cuenta administrativa local
   separada para el trabajo DDL manual que se autorice.
4. Antes de abrir/ejecutar `schema.sql` o `seed.sql`, detente: ambos contienen
   selección hard-codeada de `almacen` y el primero borra esa base. Espera una
   copia de bootstrap/seed revisada específicamente para `almacen_test`.
5. Cuando esa copia esté aprobada, selecciona `almacen_test` como esquema por
   defecto y verifica visualmente conexión/host. Aplica el baseline, luego las
   migraciones de una en una en el orden anterior y carga el seed compatible al
   final. Registra cada resultado y detente ante cualquier columna, FK, índice
   o tabla preexistente inesperada.
6. Solo después de confirmar que el esquema y datos son de prueba, usa el
   comando PowerShell anterior para correr la suite.

## Estado de esta preparación

No se conectó a MySQL, no se creó `almacen_test`, no se leyó `.env`, no se
ejecutó SQL/migraciones, no se modificaron datos y no se ejecutó
`npm run test:integration`. Hace falta aprobación del responsable para preparar
el bootstrap/seed test-only antes de cualquier ejecución.

## Resultado de preparación y uso de almacen_test (2026-12-04)

La preparación se ejecutó con la configuración privada `backend/.env.test`; el destino fue `127.0.0.1:3306`, base `almacen_test`, cuenta `backend_test_user`, MariaDB 10.4.32. No se leyó ni mostró la contraseña. El bootstrap y seed fueron copias test-only; no se ejecutaron los archivos originales ni se seleccionó/escribió `almacen`.

En la base aislada se aplicaron 001–006, 008, 010 y 011; 009 es una consulta de verificación. Para cerrar HU-06 se aplicó después la migración 012. No existe 007. `scripts/prepare-almacen-db.js` incluye 012 al preparar desde cero o reanudar el estado parcial reconocido.

Prueba posterior: 13/13 integraciones aprobadas; los 3 roles base y 6 permisos están activos; 0 roles temporales de integración. La base original `almacen` no fue conectada ni modificada por estas tareas.

La secuencia de bootstrap se amplió con `database/migrations/012_roles_permisos_estado.sql`, que se aplica después de la 011. El preparador `scripts/prepare-almacen-db.js` incluye la migración en las rutas `prepare` y `resume`.
