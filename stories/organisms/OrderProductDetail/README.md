# OrderProductDetail

Única representación visual de las líneas de una venta (detalle del pedido, órdenes recientes y
cualquier otra vista). Presentacional: no consulta datos, no calcula importes, no navega.

- `OrderProductDetail`: una línea. `OrderProductList`: colección con estado vacío.
- Contrato: `OrderProductLine` (`types.ts`). Importes como decimales exactos en unidades mayores;
  `null` = no registrado, `'0.00'` = cero real.
- Variantes (misma estructura, solo densidad): `compact` (tarjetas), `default`, `detailed`.
  El layout depende del ancho del contenedor (container queries), no del viewport.
- Navegación por callbacks: `onOpenProduct(productId)`, `onOpenExtra(productId, extraId)`.
- Desglose financiero: una sola divulgación por línea, cerrada por defecto (`defaultBreakdownOpen`). Contiene, en orden:
  la composición del total (solo si los importes registrados la reconcilian), los grupos Valor original / Descuentos y
  beneficios / Impuestos / Complementos / Consolidación, y un control para mostrar los conceptos en cero.
  Los datos fiscales (`alwaysVisible`) no se ocultan aunque valgan cero.
- Importes con `NumberFormat`; cada importe es un nodo atómico (`nowrap`, cifras tabulares).

## Origen de los datos

`mapProductLines` (`npm-pkg-hook`) convierte el carrito vendido y las líneas verificadas del motor
financiero a este contrato. Lo usan el detalle (`front-admin-storev2`) y las tarjetas (`useManageNewOrder`).
Una línea solo recibe desglose si su id es único y cantidad y cortesía coinciden con la línea verificada.

## Qué significa cada importe

| Campo | Contenido |
|---|---|
| `productTotal` | Neto del producto principal (sin complementos). Sin verificar: bruto registrado. |
| `productOriginalTotal` | Valor antes de descuentos; solo se tacha si difiere de `productTotal`. |
| `lineTotal` | Neto de la línea con complementos. Ausente si no está verificado. |
| `adjustments` | Descuento comercial e impuestos de la línea, visibles sin interacción. |
| `financials` | Grupos contables, composición del total y marca `unreconciled`, bajo demanda. |

## Inconsistencias detectadas

- Las tarjetas mostraban como importe principal el neto de la línea (con complementos) y el detalle el neto
  del producto; ahora ambos muestran los dos con etiqueta propia.
- El porcentaje del descuento de línea se deriva en el adaptador (`descuento / base descontable`) solo para
  mostrarlo; no es un dato del backend.
- `Descuento global asignado` y `Descuento comercial de la línea` pueden coincidir; el neto solo descuenta
  una vez (36.000 + 17.000 − 5.300 = 47.700). El libro de la línea muestra el comercial; el global queda en el desglose.

## Hallazgos del flujo de información

**Disponible y visible:** cantidad, precio unitario, valor original, producto y complementos antes de descuentos,
subtotal bruto, descuento propio, base y asignación del descuento global, descuento comercial, cortesía, impuesto de la
línea (código, tarifa, base, monto, incluido/adicional), neto del producto, neto de complementos y total de la línea.

**Disponible y antes descartado:** precio unitario, base del descuento global, descuento propio por separado, cortesía,
tarifa y tipo de impuesto, y el desglose por complemento (importe original, descuento, impuesto propio).

**Requiere ampliar schema y consulta:** `borneByMerchant` por línea. El motor lo calcula (impuesto por unidad de una
cortesía, a cargo del comercio) pero `SaleLineTax` no lo expone; el adaptador lo infiere con la misma regla del motor
(`free` + `PER_UNIT`). Tipo y porcentaje del descuento global existen solo a nivel de venta (`calculated.globalDiscount*`).

**No existe en el dominio:** origen o autor del descuento, referencia de promoción, motivo de una modificación de precio.
No se muestran ni se simulan.

## Relaciones contables confirmadas en el motor (`exact-cart-totals/src/cart-totals.ts`)

- `commercialDiscountAmount` = descuento propio + descuento global asignado.
- `netTotal` incluye el impuesto adicional y no el incluido.
- El impuesto por unidad de una cortesía se causa pero lo asume el comercio: no entra a lo que paga el cliente.
- La composición mostrada es `subtotal − descuento comercial + impuestos adicionales = total` y solo se presenta
  cuando esa igualdad se cumple con los importes registrados; si no, se marca «Por revisar» y no se explica.

## Resumen de pago

`OrderFinancials` (tarjetas) usa ahora `FinancialLedger`, la misma primitiva del desglose. `OrderTotals` del detalle
(`front-admin-storev2`) mantiene su propia implementación: recibe importes ya formateados (`DisplayRow.text`), así que
reutilizar la primitiva exige moverlo a `pkg-components` con valores sin formatear. Pendiente.
