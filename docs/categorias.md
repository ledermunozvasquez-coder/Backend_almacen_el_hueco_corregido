# Spec 004 — Categorías de productos

## Endpoints

| Método | Ruta | Comportamiento |
|---|---|---|
| `POST` | `/api/v1/categorias` | Crea una categoría raíz con nombre y descripción. |
| `GET` | `/api/v1/categorias?page&limit&estado&q` | Lista por orden alfabético, estado, id o nombre; incluye cantidad de productos. |
| `GET` | `/api/v1/categorias/:id` | Devuelve detalle y productos asociados. |
| `PATCH` / `PUT` | `/api/v1/categorias/:id` | Responde `501 ESQUEMA_CATEGORIAS_PENDIENTE` porque la spec exige historial, pero falta `HistorialCategoria`. |
| `PATCH` | `/api/v1/categorias/:id/estado` | Cambia el estado físico 1/0 y devuelve activa/inactiva. |
| `DELETE` | `/api/v1/categorias/:id` | Elimina solo si no hay productos asociados; en caso contrario devuelve 409. |
| `GET` | `/api/v1/categorias/:id/historial` | Responde `501` hasta que exista `HistorialCategoria`. |
| `POST` | `/api/v1/categorias/:id/historial/:idHistorial/restauracion` | Responde `501` hasta que exista `HistorialCategoria`. |

Todas las rutas requieren JWT y el permiso semilla `Gestionar Productos`.

## Datos y limitaciones

El DDL solo define `Categoria(id, nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)` y la FK `Producto.Categoria_id`. Por eso el nombre se limita a 45 caracteres y la descripción a 100; la categoría padre no se devuelve como si existiera y se declara en `meta.campos_no_disponibles`. La creación acepta categorías raíz; una categoría padre solicitada devuelve 501 explícito.

La jerarquía y el historial de cambios/restauraciones no se implementan con memoria ni con campos inventados. Deben aprobarse y aplicarse los cambios físicos ya identificados en `database/CAMBIOS.md`.
