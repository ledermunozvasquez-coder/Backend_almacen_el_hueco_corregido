# Clasificación de tareas abiertas en Specs 001–013

Revisión de las **59 casillas abiertas** identificadas en los `tasks.md` de las
13 Specs. Se conservan abiertas; esta prioridad no sustituye aprobación del
responsable ni cambia la rúbrica.

- **Crítica:** bloquea confirmar persistencia, seguridad, inventario o la venta
  central del backend antes de una entrega funcional.
- **Importante:** requisito incluido en una Spec o validación significativa; se
  puede aceptar como limitación solo si el instructor la aprueba.
- **Mejora diferible:** requisito de extensión o notificación no esencial al
  SRS v1.0, o capacidad que requiere decisión externa. Solo se difiere dejando
  explícita la exclusión de alcance.

La clasificación de integraciones MySQL como crítica significa que la
funcionalidad no puede declararse verificada en persistencia sin ellas; no
autoriza a ejecutar ahora migraciones ni conectarse a una base.

| # | Spec / sección | Tarea pendiente (resumen fiel al `tasks.md`) | Prioridad |
|---:|---|---|---|
| 1 | 001 | Aprobar migración y estructura de `HistorialCambios` | Crítica |
| 2 | 001 | Aplicar en base de pruebas y ejecutar integración | Crítica |
| 3 | 001 | Definir si hace falta administrar/crear catálogo de permisos | Mejora diferible |
| 4 | 002 | Ejecutar integración MySQL | Crítica |
| 5 | 002 | Aprobar relación usuarios-ventas/compras antes de habilitar borrado | Importante |
| 6 | 002 | Aprobar soporte físico para `ubicacion` | Mejora diferible |
| 7 | 003 | Ejecutar integración MySQL | Crítica |
| 8 | 003 | Aprobar persistencia de intentos/sesiones y `TokenRecuperacion` | Importante |
| 9 | 003 | Aprobar regla de eliminación y efecto sobre enlaces previos | Importante |
| 10 | 003 | Resolver TBD-02, rol/relación/ciudad del cliente y regla de activación | Importante |
| 11 | 004 | Ejecutar integración MySQL | Crítica |
| 12 | 004 | Aprobar columna padre e historial antes de jerarquía/edición/restauración | Importante |
| 13 | 005 | Ejecutar integración y comprobar MySQL | Crítica |
| 14 | 005 | Aprobar cambios físicos antes de habilitar endpoints bloqueados | Importante |
| 15 | 006 | Ejecutar integración MySQL | Crítica |
| 16 | 006 | Aprobar/backfill de atributos físicos antes de desbloquear operaciones | Importante |
| 17 | 007 | Ejecutar integración MySQL | Crítica |
| 18 | 008 | Integrar comprobación de cliente activo en pedidos/ventas | Importante |
| 19 | 008 | Ejecutar integración MySQL | Crítica |
| 20 | 009 HU-67 | Aplicar migraciones y conciliar reservas históricas | Crítica |
| 21 | 009 HU-68 | Aplicar migración 010 para `Clientes.Usuario_id` | Importante |
| 22 | 009 HU-68 | Configurar notificación por correo (TBD-02) | Mejora diferible |
| 23 | 009 HU-69/70 | Aplicar 011 y conciliar stock reservado antes del despliegue | Crítica |
| 24 | 009 HU-71 | Configurar notificación real al cliente | Mejora diferible |
| 25 | 009 HU-71 | Configurar notificaciones reales (tarea duplicada en la Spec) | Mejora diferible |
| 26 | 009 HU-72/73 | Probar listados contra MySQL migrado | Crítica |
| 27 | 009 HU-74/76 | Verificar datos y PDF contra MySQL migrado | Importante |
| 28 | 009 HU-75 | Verificar anulación real con migraciones aplicadas | Crítica |
| 29 | 009 HU-77 | Validar vencimientos en MySQL; la notificación de correo depende de TBD-02 | Crítica |
| 30 | 009 HU-78 | Aplicar 011 y acordar responsable del flete | Importante |
| 31 | 009 HU-79 | Verificar informes contra MySQL | Importante |
| 32 | 009 entrega | Ejecutar integración en base aislada `_test` | Crítica |
| 33 | 009 entrega | Guardar evidencia de integración | Crítica |
| 34 | 010 Créditos | Resolver política de intereses/mora (TBD-07) | Importante |
| 35 | 010 Créditos | Aplicar migraciones oficiales y verificar MySQL | Crítica |
| 36 | 010 Abonos | Aplicar 004, 006 y 010 antes del despliegue | Crítica |
| 37 | 010 Abonos | Ejecutar integración en `_test` | Crítica |
| 38 | 010 entrega | Configurar correo (TBD-02) | Mejora diferible |
| 39 | 010 entrega | Resolver diferencia entre abonos en SRS v1.0 y Spec | Importante |
| 40 | 011 Consultas | Verificar consultas contra MySQL migrado | Crítica |
| 41 | 011 Escrituras | Definir y aplicar régimen/tarifa IVA (TBD-03/TBD-04) | Crítica |
| 42 | 011 Escrituras | Definir conservación de costo histórico al facturar pedidos | Importante |
| 43 | 011 Escrituras | Aplicar 005, 006, 011 y prerrequisitos; validar MySQL | Crítica |
| 44 | 011 Escrituras | Resolver naturaleza del comprobante y requisito fiscal | Crítica |
| 45 | 011 entrega | Ejecutar integración MySQL en `_test` | Crítica |
| 46 | 011 entrega | Adjuntar decisiones fiscales y evidencia de integración | Crítica |
| 47 | 012 HU-104 | Implementar filtro comparativo por vendedor (501 actual) | Importante |
| 48 | 012 HU-105 | Implementar filtro Pareto por vendedor (501 actual) | Importante |
| 49 | 012 HU-105 | Calcular rotación con existencia promedio histórica | Importante |
| 50 | 012 HU-106 | Definir formato y exportación adicional si se requiere | Mejora diferible |
| 51 | 012 HU-107 | Implementar ganancia bruta con costos históricos disponibles | Importante |
| 52 | 012 HU-107 | Excluir compras anuladas; `Compras.estado` falta en esquema | Importante |
| 53 | 012 Transversal | Ejecutar integración real | Crítica |
| 54 | 013 HU-89 | Verificar geocodificación real con Nominatim | Mejora diferible |
| 55 | 013 HU-90 | Configurar clave ORS y verificar una cotización | Mejora diferible |
| 56 | 013 HU-91 | Verificar vínculo de cotización a pedido con migración 008 | Mejora diferible |
| 57 | 013 HU-92 | Aplicar 008 y probar historial en MySQL | Mejora diferible |
| 58 | 013 HU-93 | Probar consumo real de Nominatim/ORS | Mejora diferible |
| 59 | 013 HU-93 | No declarar completa la extensión sin evidencia real | Importante |

## Lectura para el cierre

Las tareas críticas concentran aprobación y compatibilidad del esquema,
conciliación de inventario, integración MySQL y decisiones que alteran ventas y
comprobantes. No se puede afirmar entrega productiva solo por las pruebas
unitarias. Las tareas de la Spec 013 pueden quedar fuera de la entrega base solo
si el responsable confirma que esa extensión no está en la rúbrica.
