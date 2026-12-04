# Spec 003 — Gestión de acceso

## Endpoints

| Método | Ruta | Acceso | Comportamiento |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Público | Verifica usuario activo y contraseña; responde con JWT de 8 horas y datos sin hash. |
| `POST` | `/api/v1/auth/logout` | Token firmado, incluso vencido | Revoca el `jti` en esta instancia y devuelve confirmación; un token ya vencido se trata como sesión cerrada. |
| `POST` | `/api/v1/auth/recuperar` | Público | Valida correo y declara el bloqueo por token de recuperación/correo pendientes. |
| `POST` | `/api/v1/auth/restablecer` | Público | Valida token y política de contraseña; declara el bloqueo por almacenamiento de recuperación ausente. |
| `POST` | `/api/v1/auth/registro` | Público | Valida el formulario; no crea cuentas parciales mientras falte soporte de esquema y decisión de activación. |

Las respuestas JSON usan `{ ok, data, meta, error }`. Las credenciales incorrectas y cuentas inactivas comparten `401 CREDENCIALES_INVALIDAS`. Después de cinco fallos en quince minutos, el correo queda bloqueado durante quince minutos (`429 CUENTA_BLOQUEADA`).

## Hashes y JWT

Los hashes nuevos usan bcrypt con costo 10. Los hashes SHA2 de los usuarios semilla se aceptan de manera transitoria y se reemplazan por bcrypt tras una autenticación válida. No se devuelve ningún hash.

El JWT incluye `sub` y `jti`, usa HS256 y expira a las ocho horas. El middleware comprueba la revocación de los tokens emitidos con `jti`.

## Límites conocidos

El bloqueo de intentos y la lista de revocación son estructuras en memoria del proceso; un reinicio o varias instancias no comparten esos datos. No se afirma persistencia. Para cumplir la garantía operativa se requiere aprobar almacenamiento de sesiones/intentos.

`TokenRecuperacion` no existe en el esquema. La migración propuesta
[`002_token_recuperacion.sql`](../database/migraciones/002_token_recuperacion.sql)
no está aplicada y el transporte de correo está pendiente de TBD-02;
recuperación/restablecimiento responden `501 ESQUEMA_ACCESO_PENDIENTE`. El
registro también queda bloqueado: el esquema no relaciona `Usuario` con
`Clientes`, no proporciona ciudad, y la spec conserva pendiente la decisión de
activación. Tampoco se encontró un rol Cliente definido en el seed.

La integración MySQL depende de credenciales disponibles y se ejecuta con `RUN_DB_INTEGRATION=1`.
