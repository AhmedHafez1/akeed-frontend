---
title: Usar Akeed sin Shopify
description: Confirma por WhatsApp los pedidos con pago contra entrega de cualquier tienda. Conecta WooCommerce o EasyOrders, agrega pedidos manualmente o importa un archivo y paga por mensaje con saldo prepago.
order: 2
slug: standalone-platform
---

## Resumen

**Akeed: infraestructura de confirmación de pedidos contra entrega para comerciantes.**

Akeed no es solo para Shopify. Si vendes en redes sociales, en un marketplace, en otra plataforma o desde una hoja de cálculo, puedes usar Akeed por separado. Agregas a Akeed tus pedidos con pago contra entrega (COD), Akeed confirma cada uno con el cliente por WhatsApp y tú ves el resultado en tu panel.

A esto se le llama usar Akeed de forma **independiente**. El flujo de confirmación es el mismo que en Shopify. Solo cambian la forma en que llegan los pedidos y la forma en que pagas.

> [!INFO]
> Akeed sirve para confirmar pedidos contra entrega. No envía mensajes de confirmación para pedidos que ya se pagaron en línea.

## Para quién es

- Comerciantes que venden por Instagram, Facebook, WhatsApp o mediante un centro de llamadas.
- Comerciantes que reciben pedidos de un marketplace, un sitio web o una plataforma a la que Akeed aún no se conecta.
- Equipos que llevan sus pedidos contra entrega en Excel o en Google Sheets.

## Dos formas de agregar pedidos

| Forma | Ideal para | Dónde |
| --- | --- | --- |
| Verificar un pedido | Un solo pedido o una prueba rápida. | **Verificar pedido** en el panel. |
| Importar desde un archivo | Muchos pedidos a la vez desde un archivo CSV o Excel. | **Importar desde un archivo** en la barra superior. Consulta [Importación masiva de pedidos](/docs/bulk-order-import). |

Ambas formas envían la misma confirmación por WhatsApp y usan las mismas reglas de recordatorio y de falta de respuesta. Los pedidos importados aparecen en tu lista de **Confirmaciones** junto con todos los demás.

Si tienes tu propio sitio web o sistema de pedidos, este también puede enviar los pedidos a Akeed automáticamente. Consulta [API de servidor](/docs/server-api).

## Conectar una tienda en su lugar

Si tu tienda funciona con WooCommerce o EasyOrders, no agregas los pedidos tú. Elige la plataforma al registrarte, aprueba la conexión una sola vez y cada nuevo pedido contra entrega llega solo a Akeed. Akeed también registra la respuesta del cliente en el pedido de tu tienda. Consulta [Conectar WooCommerce](/docs/woocommerce) y [Conectar EasyOrders](/docs/easyorders).

Una cuenta recibe sus pedidos de un solo origen. Una cuenta conectada a una tienda no usa **Verificar pedido**, la importación por archivo ni la API de servidor.

> [!INFO]
> Solo los propietarios y administradores pueden agregar o importar pedidos. Los usuarios de solo lectura pueden ver los pedidos y los resultados, pero no pueden cambiar nada.

## Configuración en tres pasos

1. **Crea tu cuenta.** Regístrate y confirma tu correo electrónico.
2. **Configura tu tienda.** Ingresa el nombre de tu tienda y tu propio número de WhatsApp. Akeed envía los mensajes a los clientes desde su número oficial de WhatsApp, así que no necesitas conectar un número.
3. **Prueba el mensaje.** Akeed envía una confirmación de prueba gratis a tu propio número para que veas lo que ven los clientes. Puedes omitir este paso.

Después de eso ya estás en marcha. Agrega tu primer pedido o importa un archivo.

Las cuentas independientes nuevas empiezan con estos valores predeterminados: el primer mensaje se envía de inmediato, un recordatorio sale después de 2 horas y un pedido sin respuesta se marca como **Sin respuesta** 12 horas después del recordatorio. El horario de silencio está desactivado, así que los mensajes salen a cualquier hora. Actívalo para retenerlos de 22:00 a 09:00. Puedes cambiarlos en Configuración. Consulta [Reglas de automatización](/docs/automation-rules).

## Cómo funciona tu saldo

En una cuenta independiente recargas tu saldo en libras egipcias y pagas por mensaje enviado. No hay cuota mensual.

| Regla | Detalles |
| --- | --- |
| Un mensaje | Cada mensaje de WhatsApp desde el número de Akeed cuesta **1 EGP**. Desde tu propio número de WhatsApp Business cuesta **0,5 EGP**. |
| Recordatorios | Un recordatorio a un cliente que no ha respondido cuenta como otro mensaje al mismo precio. |
| Envíos fallidos | Si WhatsApp no acepta un mensaje, su importe se devuelve automáticamente a tu saldo. |
| Mensajes gratis | Las cuentas nuevas reciben **40 mensajes gratis** una sola vez, sin tarjeta de crédito. Puedes consultar tu saldo en la app. |
| Precio | Un mensaje y su recordatorio desde el número de Akeed cuestan 2 EGP en total. |
| Sin suscripción | Solo pagas al recargar tu saldo. No hay cargo mensual. |

### Recargar el saldo

Abre **Facturación y saldo**, elige un importe y continúa al pago. Puedes recargar entre 100 y 5.000 EGP por vez, en incrementos de 50 EGP. Por ejemplo, 500 EGP cubren 500 mensajes desde el número de Akeed. Paga por **Paymob** con tarjeta o Vodafone Cash. Se aplica el precio que aparece en la página de facturación.

Las recargas más grandes suman mensajes de bono: 4 % desde 500 EGP, 8 % desde 1.000 EGP, 10 % desde 2.000 EGP y 12 % con 5.000 EGP. Por ejemplo, 1.000 EGP suman 80 mensajes de bono. La página de facturación muestra el bono antes de pagar. Si se reembolsa una recarga, también se retira su bono.

Akeed nunca pide ni almacena los datos de tu tarjeta o de tu billetera. El importe se agrega a tu saldo cuando Paymob confirma el pago.

> [!WARNING]
> Si agotas tu saldo, las confirmaciones nuevas se detienen hasta que lo recargues. Revisa tu saldo antes de iniciar una importación grande.

## Qué cambia respecto a Shopify

| | Shopify | WooCommerce o EasyOrders | Independiente |
| --- | --- | --- | --- |
| Cómo llegan los pedidos | Automáticamente desde tu tienda. | Automáticamente desde tu tienda. | Los agregas tú, uno por uno, desde un archivo o desde tu servidor. |
| Dónde aparecen los resultados | En tu panel de Akeed y en tu pedido de Shopify. | En tu panel de Akeed y en el pedido de tu tienda. | En tu panel de Akeed. |
| Cómo pagas | Un plan mensual que cobra Shopify. | Saldo prepago que recargas mediante Paymob. | Saldo prepago que recargas mediante Paymob. |

En los pedidos que agregas tú, Akeed no cambia nada en otro sistema. Usa el estado de tu panel para decidir qué enviar.

## Errores comunes

| Error | Mejor opción |
| --- | --- |
| Iniciar una importación grande con poco saldo | Revisa primero tu saldo. Akeed solo empieza si el saldo cubre todos los pedidos de la importación. |
| Enviar el pedido antes de que el cliente confirme | Envía primero los pedidos con estado **Confirmado**. |
| Olvidar el costo de los recordatorios | Calcula hasta 2 EGP por pedido desde el número de Akeed. |
| Esperar que se confirmen los pedidos pagados en línea | Solo se confirman los pedidos contra entrega. |

## Preguntas frecuentes

### ¿Se necesita una tienda Shopify?

No. Las cuentas independientes no necesitan Shopify ni ninguna otra plataforma.

### ¿Akeed es distinto para las tiendas Shopify?

Las tiendas Shopify instalan Akeed desde Shopify, reciben los pedidos automáticamente y usan un plan mensual que cobra Shopify. Los demás comerciantes crean una cuenta, conectan una tienda WooCommerce o EasyOrders o agregan sus propios pedidos, y pagan por mensaje con saldo prepago.

### ¿Se necesita una cuenta propia de WhatsApp Business?

No. Por defecto, Akeed envía las confirmaciones desde su número oficial de WhatsApp. También puedes conectar tu propio número de WhatsApp Business para que los clientes reciban las confirmaciones desde el número de tu negocio, con el número de Akeed como respaldo. Consulta [Usar tu propio número de WhatsApp](/docs/own-whatsapp-number).

### ¿El equipo puede compartir una cuenta?

Sí. Los propietarios y administradores pueden agregar e importar pedidos. Los usuarios de solo lectura no pueden hacer cambios.

## Guías relacionadas

- [Conectar WooCommerce](/docs/woocommerce)
- [Conectar EasyOrders](/docs/easyorders)
- [Importación masiva de pedidos](/docs/bulk-order-import)
- [API de servidor](/docs/server-api)
- [Primeros pasos](/docs/getting-started)
- [Confirmación de pedidos](/docs/order-confirmation)
- [Preguntas frecuentes generales](/docs/general-faq)
