# Clientes — Spec 008

Base URL: `/api/v1`. Respuestas JSON con `{ ok, data, meta, error }`. Las consultas, altas y ediciones requieren JWT de Administrador o Vendedor; borrar lógicamente y cambiar el estado requieren rol Administrador.

## Endpoints

| Método y ruta | Acceso | Comportamiento |
|---|---|---|
| `GET /clientes?page&limit&tipo&estado&q` | Administrador o Vendedor | Lista/busca por documento, tipo de documento, nombres registrados, teléfono y correo físicos. |
| `GET /clientes/:id` | Administrador o Vendedor | Perfil físico, créditos y cinco pedidos más recientes. |
| `POST /clientes` | Administrador o Vendedor | Valida la ficha y consentimiento, luego devuelve `501 ESQUEMA_CLIENTES_PENDIENTE` porque el consentimiento y datos obligatorios no pueden persistirse. |
| `PUT /clientes/:id` | Administrador o Vendedor | Actualiza columnas físicas (`tipo_documento`, `documento`, `nombre_registrado`, nombres, apellidos, teléfono, correo y tipo); los campos ausentes responden `501`. |
| `DELETE /clientes/:id` | Administrador | Borrado lógico (`estado_cliente=0`) solo cuando no existen pedidos; en caso contrario devuelve `409`. |
| `PATCH /clientes/:id/estado` | Administrador | Cambia `estado_cliente`; requiere `confirmar_pedidos_pendientes: true` si hay pedidos pendientes, confirmados o en preparación. |

Errores comunes: validación `422`, cliente inexistente `404`, pedidos vinculados `409`, falta de autenticación/permisos `401`/`403`. Los datos personales de clientes no se devuelven como razón social o contacto si el esquema no permite distinguirlos.

## Límites del esquema vigente

`Clientes` contiene documento, tipo de documento, nombres, teléfono, correo, fechas, `estado_cliente` y `Tipo_Cliente_id`. El tipo y porcentaje se consultan en `Tipo_Cliente`. La tabla no contiene razón social, domicilio, ciudad, vendedor asignado, consentimiento/fecha de autorización ni relación con `Usuario`. El documento es único; no existe una columna NIT separada.

El alta no se simula ni persiste parcialmente: sin guardar la autorización de tratamiento no es seguro aceptar la ficha con datos personales. `CAMBIOS.md` registra `id_vendedor_asignado` y las demás brechas detectadas; todas requieren aprobación. No se modificaron `schema.sql` ni `seed.sql`.

La creación de pedidos/ventas para clientes inactivos deberá aplicar esta misma regla al completarse Specs 009 y 011. Hasta esa integración, no se afirma que el criterio de éxito transversal esté cubierto.

## Ejemplo de consulta

```json
{
  "ok": true,
  "data": [{
    "id_cliente": 2,
    "tipo_documento": "Cédula",
    "documento": "1001234567",
    "nombre_registrado": "Ever Julio",
    "tipo_cliente": "Al Detal",
    "porcentaje_tipo_cliente": 25,
    "telefono": "3154445566",
    "correo": "ever.julio@email.com",
    "estado": "activo",
    "razon_social": null,
    "direccion": null,
    "ciudad": null,
    "id_vendedor_asignado": null,
    "acepta_tratamiento_datos": null
  }],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "campos_no_disponibles": [
      "Clientes.razon_social",
      "Clientes.direccion",
      "Clientes.ciudad",
      "Clientes.id_vendedor_asignado",
      "Clientes.acepta_tratamiento_datos",
      "Clientes.fecha_autorizacion"
    ]
  },
  "error": null
}
```

## Pruebas

Desde `backend/`, ejecutar `npm test`. La integración real requiere base de pruebas y `RUN_DB_INTEGRATION=1`; MySQL no se ha verificado.
