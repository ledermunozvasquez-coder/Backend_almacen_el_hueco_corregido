# Spec 002 — Gestión de usuarios

## Endpoints

| Método | Ruta | Acceso | Función |
|---|---|---|---|
| `POST` | `/api/v1/usuarios` | Administrador con `Gestionar Usuarios` | Crea una cuenta; la contraseña se almacena con bcrypt, costo 10. |
| `GET` | `/api/v1/usuarios?page&limit&rol&estado&q` | Administrador con `Gestionar Usuarios` | Lista y filtra cuentas, máximo 100 por página. |
| `GET` | `/api/v1/usuarios/:id` | Administrador con `Gestionar Usuarios` | Consulta el detalle sin exponer el hash. |
| `PUT` | `/api/v1/usuarios/:id` | Administrador con `Gestionar Usuarios` | Actualiza los campos permitidos de la cuenta. |
| `PATCH` | `/api/v1/usuarios/:id/estado` | Administrador con `Gestionar Usuarios` | Activa o inactiva una cuenta. |
| `DELETE` | `/api/v1/usuarios/:id` | Administrador con `Gestionar Usuarios` | Responde `501 ESQUEMA_USUARIOS_PENDIENTE` hasta poder verificar las dependencias de ventas y compras. |
| `GET` | `/api/v1/usuarios/me` | Usuario autenticado | Consulta el perfil propio. |
| `PUT` | `/api/v1/usuarios/me` | Usuario autenticado | Actualiza datos personales; cambiar documento, tipo, ubicación o rol responde 403. |
| `GET` | `/api/v1/reportes/usuarios?rol&estado&formato` | Administrador con `Gestionar Usuarios` | Descarga PDF (`formato=pdf`) o Excel (`formato=excel`) con filtros y totales. |

Las respuestas JSON conservan `{ ok, data, meta, error }`. Las descargas de reportes usan los tipos MIME de PDF y XLSX.

## Validaciones y seguridad

- Los datos se validan antes de llegar al servicio.
- Las consultas usan `mysql2/promise` y parámetros; los nombres de columna de actualizaciones vienen de una lista permitida.
- Correo y documento duplicados se reportan como `409`.
- Los hashes nunca forman parte del modelo de salida.
- Un hash nuevo usa bcrypt con costo 10.
- La autorización administrativa requiere usuario activo, rol Administrador y permiso `Gestionar Usuarios`.
- Las búsquedas comparan en minúsculas para no depender de la collation de MySQL.

## Límites del esquema físico actual

`Usuario` no tiene la columna `ubicacion`; detalle, perfil y reporte declaran `campos_no_disponibles: ["ubicacion"]` en `meta` en vez de inventar un valor.

`Ventas` y `Compras` no tienen una referencia al usuario responsable. No es posible comprobar la regla de HU-18 que prohíbe eliminar usuarios con ventas o compras. Por eso el endpoint no ejecuta `DELETE` ni finge que la comprobación está completa. Para habilitarlo, se requiere aprobar y aplicar las relaciones identificadas en `database/CAMBIOS.md` y decidir cómo relacionar usuarios con compras.

## Dependencias

- `bcryptjs`: hash de contraseñas en CommonJS.
- `pdfkit` y `exceljs`: exportación de los formatos exigidos por HU-21, justificados en `002-gestion-usuarios/plan.md`.

La prueba de integración (`tests/usuarios.integration.test.js`) solo se ejecuta con `RUN_DB_INTEGRATION=1` y requiere una base configurada. Las pruebas unitarias no requieren MySQL.
