# Auditoría de referencias al SRS

## Resultado de búsqueda

Se buscaron nombres `SRS` en el repositorio. Los únicos artefactos SRS
localizados son `v1.0/SRS-Almacen_El_hueco-v1.0.md` y su copia `.docx`. No se
encontró `SRS-Almacen_El_hueco-v2.0.md`; por tanto, no se puede confirmar que
exista ni que las secciones citadas coincidan con las Specs.

El SRS v1.0 es la única fuente normativa disponible en este checkout. Esto no
significa que las Specs hayan sido plenamente cotejadas contra él. Los
requisitos de las Specs que exceden el SRS v1.0 deben tratarse como propuestas
de alcance del proyecto hasta que el instructor/responsable los confirme.

## Especificaciones con cita histórica a v2.0

Se corrigió únicamente la atribución de fuente en cada `spec.md`; no se
reemplazó ni eliminó el contenido funcional original. Las secciones citadas
quedan expresamente identificadas como no verificadas:

| Spec | Referencia histórica no verificada |
|---|---|
| 001 Roles y permisos | SRS v2.0 §4.1 |
| 002 Gestión de usuarios | SRS v2.0 §4.2 |
| 003 Gestión de acceso | SRS v2.0 §4.3 |
| 004 Categorías | SRS v2.0 §4.4 |
| 005 Productos | SRS v2.0 §4.5 |
| 006 Proveedores | SRS v2.0 §4.6 |
| 007 Compras | SRS v2.0 §4.7 |
| 008 Clientes | SRS v2.0 §4.8 |
| 009 Pedidos | SRS v2.0 §4.9 |
| 010 Créditos y abonos | SRS v2.0 §4.10 |
| 011 Ventas | SRS v2.0 §4.11 |
| 012 Desempeño | SRS v2.0 §4.12 |

La Spec 013 es una extensión de integración de envíos; no se acredita como
requisito del SRS v1.0. `constitution.md`, README y la documentación de entrega
se alinearon para que no presenten el SRS v2.0 ausente como fuente confirmada.

## Trazabilidad limitada

El SRS v1.0 enumera 31 requisitos funcionales con identificadores de dominio.
El schema incluye además RF-18 y RF-19 para devoluciones/reingreso, pero esos dos
requisitos no aparecen en el SRS v1.0 ni cuentan con reglas de negocio SDD
aprobadas. RF-PED-03 (cancelar un pedido separado vencido y liberar stock) no
equivale a devolver una venta. Las preguntas pendientes están en
[`PENDIENTES_DECISIONES_NEGOCIO.md`](PENDIENTES_DECISIONES_NEGOCIO.md).
