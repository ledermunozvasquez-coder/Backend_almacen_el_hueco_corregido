# Pendientes de decisiones de negocio

Este documento registra preguntas que el equipo de desarrollo no debe resolver
por su cuenta. Las respuestas deben venir del instructor o responsable del
proyecto. No son reglas ya implementadas ni evidencia de aceptación.

## Ventas

1. **IVA y comprobantes:** ¿qué régimen tributario y tarifa aplican? ¿El PDF es
   un comprobante interno o debe cumplir requisitos de factura electrónica
   DIAN? ¿Qué datos obligatorios, secuencia, logo y política de numeración debe
   incluir? Hasta responder, no presentar el PDF de reportes como factura.
2. **Reembolso al anular:** cuando una venta ya pagada se anula, ¿se devuelve el
   dinero? ¿Qué métodos y soportes se registran? ¿Cómo se ajustan créditos y
   abonos? La regla actual documentada define restituir existencias, no una
   devolución de dinero.
3. **Transferencias:** ¿confirmar una venta basta para afirmar que se verificó
   el pago, o se requiere comprobante, revisión y aprobación antes de registrar
   el pago como recibido?
4. **Cliente mostrador:** ¿debe existir como fila persistente y activa de
   `Clientes`? ¿Qué ID y datos mínimos se usarán? ¿Se atribuye al vendedor de
   caja? El código no debe inventar ese ID ni crear un registro automáticamente.
5. **Costo histórico de pedidos:** ¿se guarda `Producto.precio_compra` como
   costo en cada línea de pedido cuando se crea, para que la venta facturada
   conserve el costo original? La migración 011 agrega `Detalle_Venta.costo_unitario`;
   no agrega costo a `Detalle_pedido`, y los pedidos históricos no permiten
   reconstruirlo con certeza.

## RF-18 — Devoluciones y RF-19 — Reingreso por devolución

El SRS v1.0 disponible no define devoluciones ni reingreso. Su RF-PED-03 trata
el vencimiento de un pedido separado y la liberación de sus productos; no debe
interpretarse como una regla de devolución de una venta. El schema solo acredita
que existen cabeceras `Devoluciones`, detalles con producto/cantidad/precio, y
tablas de inventario/movimientos. El código actual tiene operaciones CRUD de
devolución y detalle, pero no contiene flujo para reingresar productos al stock
ni pruebas unitarias dedicadas que demuestren ese comportamiento.

Antes de redactar Specs SDD implementables, confirmar:

1. ¿Qué ventas pueden devolverse y dentro de qué plazo? ¿Se permite devolución
   total y parcial, y cómo se impide devolver unidades más de una vez?
2. ¿Qué datos son obligatorios (motivo, fecha, evidencia, responsable) y qué
   roles pueden registrar, aprobar, editar, anular o consultar una devolución?
3. ¿Cómo se calcula el importe que se devuelve, incluyendo descuentos, IVA,
   flete y pagos a crédito? ¿Se reembolsa dinero o se crea saldo a favor?
4. ¿En qué estado deben estar los productos para volver al inventario
   disponible? ¿Se requiere inspección, cuarentena o rechazo?
5. ¿En qué momento se registra el movimiento de inventario y qué tipo, signo,
   referencia, usuario y controles de idempotencia debe guardar?
6. ¿Qué ocurre si se corrige o anula una devolución ya aprobada, especialmente
   si sus productos ya se vendieron de nuevo?

Sin estas respuestas no se crea una especificación funcional que invente
criterios de aceptación. RF-18 queda como CRUD no acreditado; RF-19 queda sin
implementación acreditada.

## Créditos, pedidos y otras definiciones abiertas

- **Mora e intereses (TBD-07):** definir si se cobran, tasa, período, topes y
  método de cálculo. No inferirlos de campos propuestos.
- **Abonos:** aclarar la diferencia entre el comportamiento descrito en el SRS
  v1.0 y las Specs 009/010 para pagos de pedidos, crédito, estados y soportes.
- **Flete de pedidos:** decidir quién lo paga y si se incorpora al saldo. La
  aplicación no debe sumarlo sin regla aprobada.
- **Notificaciones (TBD-02):** confirmar destinatarios, eventos, canal de
  correo, plantillas, reintentos y comportamiento si falla el proveedor.
- **Permisos de ventas:** confirmar si el permiso genérico `Gestionar Ventas`
  más la restricción de rol Administrador satisface la expectativa de
  `ventas_anular` mencionada en la Spec.

## Fuente normativa

Solo se localizó el SRS v1.0 (`../../v1.0/SRS-Almacen_El_hueco-v1.0.md`). Las
referencias de Specs a SRS v2.0 no se pudieron verificar. Véase
[`AUDITORIA_REFERENCIAS_SRS.md`](AUDITORIA_REFERENCIAS_SRS.md).
