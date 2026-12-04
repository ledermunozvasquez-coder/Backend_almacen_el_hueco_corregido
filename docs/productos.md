# Productos y existencias — Spec 005

Base URL: `/api/v1`. Las respuestas usan `{ ok, data, meta, error }`. Las rutas de administración requieren JWT y permisos según se indica; el catálogo es público.

## Endpoints

| Método y ruta | Acceso | Comportamiento |
|---|---|---|
| `GET /productos?page&limit&categoria&estado&q` | `Gestionar Productos` | Lista paginada y busca por nombre o id. No devuelve costo; identifica campos ausentes en `meta`. |
| `GET /productos/:id` | `Gestionar Productos` | Detalle con datos físicos de producto/categoría e inventario. No devuelve costo. |
| `GET /productos/sin-ventas?meses=6` | `Gestionar Productos` | Sugiere productos activos sin venta dentro del período. |
| `GET /productos/existencias-bajas` | Administrador + `Gestionar Inventario` | Alerta por cantidad física menor o igual al mínimo, con última compra y proveedor si existen. |
| `GET /productos/:id/comportamiento?desde&hasta&page&limit` | `Gestionar Productos` | Ventas semanales y movimientos; `meta` indica que no hay historial físico de cambios de estado. |
| `GET /productos/:id/movimientos?page&limit&desde&hasta` | `Gestionar Productos` | Kardex disponible en `Movimiento_Inventario`; no puede incluir un documento que el esquema no relaciona. |
| `GET /catalogo?categoria&q` | Público | Lista productos activos por categoría/nombre y muestra `Producto.precio_venta` y existencia física. |
| `POST /productos` | `Gestionar Productos` | Responde `501 ESQUEMA_PRODUCTOS_PENDIENTE`; el esquema carece de campos obligatorios de Spec 005. |
| `PUT /productos/:id` | `Gestionar Productos` | Responde `501 ESQUEMA_PRODUCTOS_PENDIENTE`; edición e historial de costo/precio no pueden completarse. |
| `PATCH /productos/:id/estado` | `Gestionar Productos` | Responde `501 ESQUEMA_PRODUCTOS_PENDIENTE`; falta motivo, stock reservado e historial. |
| `DELETE /productos/:id` | `Gestionar Productos` | Responde `501 ESQUEMA_PRODUCTOS_PENDIENTE`; falta auditoría de usuario/fecha y no se simula la eliminación. |
| `POST /productos/:id/imagenes` | Administrador + `Gestionar Productos` | Responde `501 ESQUEMA_PRODUCTOS_PENDIENTE`; no existe `ImagenProducto` ni persistencia aprobada. |
| `POST /productos/:id/ajustes` | Administrador + `Gestionar Inventario` | Registra aumento de existencia y movimiento en una transacción. Si el conteo reduce el stock, responde `501` mientras no exista `Producto.stock_reservado`; si no cambia, responde `422`. |

Todos los errores de validación devuelven `422`. Los ids inexistentes devuelven `404`; la falta de autenticación/permisos devuelve `401`/`403`.

## Operaciones compartidas de inventario

El servicio común ya implementa `reservar`, `liberarReserva` y `registrarSalida`
con transacciones y bloqueo de las filas de `Inventario` y `Producto`. Una
reserva cambia `Producto.stock_reservado`, no `Inventario.cantidad`; una salida
física descuenta la cantidad una sola vez y registra `Movimiento_Inventario`.
Las salidas pueden consumir una reserva existente o comprobar existencia
disponible para una venta directa.

Estas operaciones internas requieren `003_productos_inventario.sql` aprobada y
aplicada y el backfill posterior a la carga de datos con
`003b_reconciliar_stock_reservado.sql`. Si `stock_reservado` sigue NULL porque no se completó el backfill, el
servicio falla con `503 RESERVAS_SIN_BACKFILL` y no autoriza la operación. Los
módulos de pedidos y ventas aún no las invocan desde endpoints porque sus
propias operaciones siguen bloqueadas por campos y decisiones pendientes.

## Ejemplos de respuesta

Listado exitoso (`200`):

```json
{
  "ok": true,
  "data": [
    {
      "id_producto": 12,
      "nombre": "Jean azul",
      "id_categoria": 3,
      "categoria": "Jeans",
      "precio_venta": 50000,
      "estado": "activo",
      "existencia_fisica": 8,
      "stock_minimo": 2
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "campos_no_disponibles": ["codigo", "talla", "color", "stock_reservado"],
    "costo_oculto": true
  },
  "error": null
}
```

Error de validación (`422`):

```json
{
  "ok": false,
  "data": null,
  "meta": null,
  "error": {
    "code": "VALIDACION_FALLIDA",
    "message": "Uno o más campos no son válidos",
    "details": [
      {
        "campo": "costo",
        "ubicacion": "body",
        "mensaje": "El costo debe ser un número no negativo"
      }
    ]
  }
}
```

Operación que requiere un cambio SQL no aprobado (`501`):

```json
{
  "ok": false,
  "data": null,
  "meta": null,
  "error": {
    "code": "ESQUEMA_PRODUCTOS_PENDIENTE",
    "message": "La operación requiere columnas o entidades que no existen en schema.sql",
    "details": {
      "operacion": "crear_producto",
      "pendientes": ["Producto.codigo", "Producto.talla", "ImagenProducto"]
    }
  }
}
```

## Límites físicos y cambios pendientes

Las consultas usan exclusivamente tablas/columnas presentes en
`database/schema.sql`. `CAMBIOS.md` registra campos de producto, `ImagenProducto`,
parámetros y kardex como propuestas pendientes; no se modificó ni se considera
aprobado ningún cambio del esquema físico.

Hasta que se aprueben y apliquen esos cambios:

- No hay SKU/código, referencia, descripción extendida, talla, color ni imágenes.
- No existe `stock_reservado`; por lo tanto, el sistema solo reporta existencia física y no puede autorizar una salida o reducción segura.
- No existe permiso `productos.ver_costos`; el costo se omite.
- No hay precios por tipo de cliente ni configuración de márgenes consultable; el catálogo informa que usa el precio físico `precio_venta`.
- No se puede registrar historial de precios, cambios de estado ni eliminación, ni asociar kardex a documentos.

## Pruebas

Desde `backend/`, ejecutar: `npm test` para la suite completa.

La integración real se habilita con `RUN_DB_INTEGRATION=1` después de configurar una base de pruebas con el esquema vigente. No se afirma que la conexión a MySQL esté comprobada.
