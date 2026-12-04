# Proveedores — Spec 006

Base URL: `/api/v1`. Respuestas con sobre `{ ok, data, meta, error }`.

## Endpoints

| Método y ruta | Acceso | Resultado |
|---|---|---|
| `GET /proveedores?page&limit&q` | JWT de Administrador o Vendedor | Lista/busca por NIT, documento, nombre registrado, teléfono y correo físicos. No afirma estado activo. |
| `GET /proveedores?estado=activo` | JWT de Administrador o Vendedor | `501 ESQUEMA_PROVEEDORES_PENDIENTE`: no existe `Proveedores.estado`. |
| `GET /proveedores/:id` | JWT de Administrador o Vendedor | Campos físicos y hasta cinco compras más recientes. |
| `POST /proveedores` | Administrador + `Gestionar Compras` | `409` si el NIT físico está duplicado; si no, `501` porque el modelo no puede persistir la ficha completa. |
| `PUT /proveedores/:id` | Administrador + `Gestionar Compras` | `404` si falta; `409` si cambia NIT con compras; en otros casos `501` hasta disponer de estado y atributos completos. |
| `PATCH /proveedores/:id/estado` | Administrador + `Gestionar Compras` | `501`: falta estado del proveedor y estado de compras para verificar pendientes. |
| `DELETE /proveedores/:id` | Administrador + `Gestionar Compras` | Elimina únicamente si no existen compras; devuelve `409` si la FK detecta una compra. |

Las rutas de consulta admiten los dos roles expresamente nombrados en SRS v1.0. El Vendedor no tiene `Gestionar Compras` en el seed, así que las lecturas se autorizan por rol y no por un permiso de otro módulo. Las operaciones de escritura requieren rol Administrador y el permiso semilla disponible.

## Límites del esquema

`Proveedores` contiene `id`, `tipo_documento`, `documento`, `primer_nombre`, `segundo_nombre`, `primer_apellido`, `segundo_apellido`, `nit_proveedor`, `telefono`, `correo_electronico`, `fecha_creacion` y `fecha_actualizacion`. No contiene `razon_social`, régimen, ciudad, ubicación, dirección, contacto diferenciado, estado ni categoría de productos. `Compras` tampoco tiene estado para identificar compras pendientes.

El seed usa `primer_nombre` con valores que parecen nombres comerciales. Se devuelve como `nombre_registrado`, no como `razon_social` ni como `nombre_contacto`. El `estado` del modelo se devuelve `null` y `meta.estado_verificado` es `false`; no se presume que todos los registros estén activos.

El plan y las propuestas pendientes de aprobación están en
[`plan.md`](../../006-proveedores/plan.md) y `database/CAMBIOS.md`. No se
modificaron `schema.sql` ni `seed.sql`.

## Ejemplos

Lectura exitosa:

```json
{
  "ok": true,
  "data": [{
    "id_proveedor": 1,
    "nit": "812345678",
    "nombre_registrado": "Textiles del Sur",
    "razon_social": null,
    "estado": null,
    "telefono": "6041234567",
    "correo": "ventas@example.test"
  }],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "estado_verificado": false,
    "filtro_estado_aplicado": false
  },
  "error": null
}
```

Validación (`422`):

```json
{
  "ok": false,
  "data": null,
  "meta": null,
  "error": {
    "code": "VALIDACION_FALLIDA",
    "message": "Uno o más campos no son válidos",
    "details": [{
      "campo": "correo",
      "ubicacion": "body",
      "mensaje": "El correo debe ser válido y no superar 100 caracteres"
    }]
  }
}
```

Cambio de estado pendiente (`501`):

```json
{
  "ok": false,
  "data": null,
  "meta": null,
  "error": {
    "code": "ESQUEMA_PROVEEDORES_PENDIENTE",
    "message": "La operación requiere columnas de proveedor que no existen en schema.sql",
    "details": {
      "operacion": "cambiar_estado",
      "pendientes": ["Proveedores.estado", "Compras.estado"]
    }
  }
}
```

## Pruebas

Desde `backend/`, ejecutar `npm test`. La integración real requiere `RUN_DB_INTEGRATION=1` y configuración MySQL; la conexión no se ha afirmado ni probado.
