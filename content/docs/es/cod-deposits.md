---
title: Depósitos contra entrega
description: Pide un depósito a los pedidos contra entrega confirmados, revisa el comprobante y envía con el monto correcto a cobrar.
order: 13
slug: cod-deposits
---

## Resumen

Cuando un cliente confirma un pedido contra entrega, Akeed puede pedirle por WhatsApp que pague un depósito por InstaPay o transferencia a billetera y envíe el comprobante. El pedido espera hasta que revises el comprobante, así solo envías pedidos con dinero detrás.

Akeed no cobra ni verifica dinero. Comprueba siempre que el depósito llegó a tu propia cuenta antes de aceptarlo. Las tiendas Shopify con Basic, Pro o Scale pueden usar depósitos contra entrega. Las tiendas que ya tenían activados los depósitos en Starter los conservan mientras sigan en ese plan.

## Actívalo

1. Abre **Configuración › Depósito**.
2. Marca **Pedir un depósito después de que el cliente confirme**.
3. Elige **Monto fijo** o **Porcentaje del total del pedido** e ingresa el monto. Agrega un **Total mínimo del pedido** si los pedidos pequeños deben omitir el depósito.
4. Ingresa el **Nombre del titular de la cuenta** y un **Enlace de InstaPay**, un número de billetera o ambos.
5. Elige cuánto tiempo tienen los clientes para pagar en **Marcar como no pagado después de**.
6. Revisa la **Vista previa del mensaje**: es el mensaje exacto que recibe el cliente.
7. Haz clic en **Guardar**.

En **Pedir un depósito a**, elige **Todos los pedidos** o **Solo clientes de riesgo**. Con **Solo clientes de riesgo**, los clientes con la etiqueta Confiable o sin etiqueta confirman sin depósito. Aun así, puedes pedir un depósito en cualquier pedido que no se haya enviado, desde su menú **⋯**.

## Revisa un comprobante

Cuando el cliente envía un comprobante, el pedido aparece como **Comprobante por revisar** en **Requieren tu acción**. Haz clic en **Comprobantes por revisar** para ver solo esos pedidos y luego en **Revisar** en un pedido.

- **Depósito recibido**: el dinero llegó a tu cuenta. Akeed confirma el pedido y calcula el monto contra entrega.
- **Pedir un nuevo comprobante**: el comprobante es incorrecto o ilegible. Akeed pide al cliente uno nuevo por WhatsApp.
- **Omitir depósito**: confirma el pedido sin depósito. El cliente paga el total completo en la entrega.

Los detalles del pedido muestran el total del pedido, el depósito y el monto a cobrar contra entrega junto al comprobante. Haz clic en el comprobante para verlo en tamaño completo. Los comprobantes se eliminan después de 30 días.

## Etiquetas de Shopify y una vista guardada

Akeed mantiene una etiqueta de depósito en el pedido de Shopify, para que tu equipo vea en qué punto está sin abrir Akeed:

- `Akeed: Waiting for deposit`: el cliente confirmó y aún no envió un comprobante.
- `Akeed: Receipt to review`: un comprobante te espera.
- `Akeed: Deposit Not Paid`: venció el plazo sin comprobante.
- `Akeed: Deposit Received`: aceptaste el depósito.

`Akeed: Verified` se agrega solo cuando el depósito está resuelto y el monto contra entrega está listo. Basa tus envíos en `Akeed: Verified`, no en la creación del pedido.

Para listar en Shopify los pedidos que esperan un depósito:

1. Abre **Orders** en el panel de Shopify.
2. Filtra por **Tagged with** `Akeed: Receipt to review` (u otra etiqueta de depósito).
3. Haz clic en **Save as** y nombra la vista, por ejemplo **Depósitos por revisar**.

## Revisa el monto antes de enviar

### Cuando Akeed actualiza el pedido

Con **Descontar el depósito del pedido de Shopify** marcado, Akeed edita el pedido de Shopify después de que aceptas el depósito, y el monto pendiente baja en el valor del depósito. Revisa el saldo pendiente del pedido en Shopify antes de enviar: es lo que cobra el mensajero. Si la edición falla, el pedido muestra **Falló la actualización en Shopify**; haz clic en **Intentar de nuevo**.

### Cuando usas tu propio flujo de envío

Con la opción de descuento desactivada, Akeed no edita el pedido. En su lugar, Akeed muestra **Confirma el monto contra entrega**:

1. Abre el pedido en Akeed y haz clic en **Copiar** junto a **Monto a cobrar contra entrega**.
2. Ingresa ese monto donde tu mensajero o app de envíos lee el monto contra entrega.
3. De vuelta en Akeed, marca la casilla y haz clic en **Confirmar monto contra entrega**.

Akeed también escribe el total del pedido, el depósito y el monto contra entrega en el campo del pedido de Shopify `akeed.cod_deposit`, para las apps de envío que lo leen.

## Pedidos no pagados

Cuando vence el plazo sin comprobante, el pedido muestra **Depósito no pagado** en **Requieren tu acción**.

- Por defecto, tú decides: abre el pedido y haz clic en **Cancelar pedido**, o espera el comprobante.
- Con **Cancelar automáticamente los pedidos no pagados** marcado, Akeed cancela el pedido en Shopify cuando vence el plazo.

## Mensajes y facturación

La solicitud de depósito reemplaza el mensaje de agradecimiento y usa 1 mensaje. Cada respuesta del depósito, como **Comprobante recibido** o **Depósito confirmado**, también usa 1 mensaje. Pedir un nuevo comprobante usa 1 mensaje.
