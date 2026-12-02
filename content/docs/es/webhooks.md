---
title: Webhooks
description: Recibe en tu servidor la respuesta del cliente en cuanto confirma o cancela un pedido en WhatsApp.
order: 6
slug: webhooks
---

## Descripción general

Un webhook avisa a tu servidor de la respuesta del cliente. Cuando el cliente confirma o cancela en WhatsApp, Akeed envía una solicitud HTTPS firmada a la dirección que elijas, para que tu sistema envíe o detenga el pedido sin abrir el panel.

**El cliente responde en WhatsApp → Akeed guarda la respuesta → solicitud firmada a tu servidor → tu sistema actualiza el pedido**

[Abrir la guía completa para desarrolladores (en inglés)](/en/docs/webhooks)

> [!INFO]
> Los webhooks están disponibles en las cuentas independientes y cubren los pedidos de cualquier origen: [Server API](/docs/server-api), importación, tienda conectada o panel.

## Cómo configurarlo

1. Abre **Configuración → Webhooks**.
2. Escribe la URL del endpoint. Debe empezar por `https://` y ser accesible desde internet.
3. Elige los eventos: **Pedido confirmado**, **Pedido cancelado** o ambos, y selecciona **Guardar**.
4. El **secreto de firma** se muestra una sola vez. Cópialo y entrégalo a tu desarrollador de forma segura.
5. Selecciona **Enviar prueba** para comprobar que tu servidor recibe las solicitudes.

> [!WARNING]
> El secreto de firma demuestra que la solicitud viene de Akeed. Guárdalo solo en el servidor y, si se filtra, selecciona **Cambiar secreto**.

## Lo que debes saber

| Pregunta | Respuesta |
| --- | --- |
| ¿Cuándo se envía un evento? | Solo cuando el propio cliente responde en WhatsApp. Los cambios que haces en el panel no envían eventos. |
| ¿Qué contiene la solicitud? | El id del pedido en tu sistema, su estado y la hora de la respuesta. No incluye nombre, teléfono, dirección ni importe del cliente. |
| ¿Y si mi servidor está caído? | Akeed reintenta hasta 8 veces en 24 horas. |
| ¿Puede llegar un evento dos veces? | Sí. Cada evento tiene un id fijo, así que tu sistema debe ignorar un id ya procesado. |
| ¿Dónde veo los envíos? | En **Entregas recientes**, en la misma pantalla. |

## Guías relacionadas

- [Guía completa para desarrolladores (en inglés)](/en/docs/webhooks)
- [Server API](/docs/server-api)
- [Confirmación de pedidos](/docs/order-confirmation)
