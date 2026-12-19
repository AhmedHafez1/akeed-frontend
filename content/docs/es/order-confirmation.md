---
title: Confirmación de pedidos
description: Conoce cómo Akeed confirma por WhatsApp los pedidos contra entrega y qué hacer con cada estado en tu flujo diario de envíos.
order: 7
slug: order-confirmation
---

## Resumen

Akeed te ayuda a confirmar los pedidos con pago contra entrega (COD) antes de enviarlos.

Cuando se crea un nuevo pedido contra entrega que cumple los requisitos, Akeed envía al cliente un mensaje de confirmación por WhatsApp, espera la respuesta y luego actualiza el estado del pedido en tu panel.

Así tu equipo recibe una señal clara de «enviar» o «retener».

Los pedidos pueden llegar de Shopify, de un pedido que agregas manualmente o de un archivo que importas. Después del primer mensaje, todos siguen el mismo flujo. Consulta [Usar Akeed sin Shopify](/docs/standalone-platform) e [Importación masiva de pedidos](/docs/bulk-order-import).

## Por qué importa

Las operaciones con pago contra entrega suelen perder dinero en dos puntos:

- Pedidos enviados antes de verificar la intención del cliente.
- Pedidos cuya entrega falla porque el cliente no responde.

La confirmación de pedidos ayuda a reducir ambos.

## Cómo funciona el flujo

1. Akeed comprueba si el pedido cumple los requisitos para la confirmación de pago contra entrega.
2. Akeed envía un mensaje de confirmación por WhatsApp.
3. El cliente confirma, cancela o no responde.
4. Akeed actualiza el estado y lo muestra en las vistas del panel.
5. Las reglas de recordatorio y de aviso se aplican según tu configuración.
6. En una tienda conectada, Akeed registra la respuesta en el pedido: una etiqueta en Shopify, un estado en EasyOrders, una nota o un estado de cancelado en WooCommerce.

> [!INFO]
> El flujo principal de confirmación de Akeed es para pedidos contra entrega.

## Estados y qué hacer con cada uno

| Estado | Significado | Acción recomendada |
| --- | --- | --- |
| Esperando inicio | Importado desde un archivo y en espera. Aún no se ha enviado ningún mensaje. | Inicia la confirmación desde la pantalla de importación, o sube el archivo de nuevo si pasó el plazo de 24 horas. |
| Pendiente | La verificación existe, pero aún no se ha enviado el primer mensaje. | Espera un momento y, si sigue pendiente demasiado tiempo, revisa la configuración de retraso. |
| Enviado | El mensaje se envió correctamente. | Espera la respuesta del cliente. |
| Entregado | WhatsApp informa que el mensaje se entregó. | Sigue atento a la respuesta. |
| Leído | El cliente abrió el mensaje. | Sigue atento o deja que actúe el recordatorio automático. |
| Confirmado | El cliente confirmó el pedido. | Dale prioridad en la preparación. |
| Cancelado | El cliente canceló (o el comerciante canceló por falta de respuesta). | No lo envíes. |
| Sin respuesta | No hubo respuesta dentro del plazo de aviso que configuraste. | Revísalo pronto y aplica tu política de cancelación. |
| No entregado en WhatsApp | WhatsApp no pudo entregar el mensaje al número del cliente. Akeed no envía recordatorio y no cuenta el mensaje en tu uso. | Llama al cliente y después confirma o cancela el pedido manualmente. |
| En espera de envío | Se agotaron las confirmaciones de tu plan o tu saldo, así que el mensaje no se envió. No se cobra nada. | Mejora tu plan o recarga el saldo. Akeed lo enviará automáticamente. |
| Fallido | El envío falló o fue bloqueado. | Revisa la calidad del teléfono, el uso del plan o el saldo, y la configuración. |
| Posible duplicado | El cliente hizo otro pedido con el mismo teléfono y total en las últimas 24 horas. Akeed retuvo este: no se envió ni se cobró nada. | Compáralo con el pedido anterior y luego envía la confirmación o cancela el pedido. |
| Cliente de riesgo | El cliente tiene la etiqueta De riesgo y tu tienda retiene sus pedidos. Akeed retuvo este: no se envió ni se cobró nada. | Envía la confirmación, pide un depósito (Shopify) o cancela el pedido. |

## Flujo de trabajo práctico para el comerciante

### 1) Envía primero los pedidos confirmados

Usa el estado confirmado como tu cola de preparación más segura.

### 2) Revisa a diario los pedidos sin respuesta

No dejes que se acumulen los pedidos sin respuesta. Decide si reintentar o cancelar según tu procedimiento.

### 3) Da seguimiento a los envíos fallidos

Un envío fallido es una señal operativa, no solo un número del panel.

## Errores comunes

| Error | Mejor opción |
| --- | --- |
| Enviar todos los pedidos contra entrega sin esperar el estado | Haz de «primero los confirmados» tu regla predeterminada. |
| Dejar los pedidos sin respuesta sin revisar durante días | Agrega una rutina diaria de revisión de pedidos sin respuesta. |
| Desactivar la automatización sin un proceso alternativo | Asigna un responsable del proceso manual antes de desactivar la automatización. |
| Tratar «entregado» como «confirmado» | Solo «confirmado» debe guiar las decisiones de envío. |

## Solución de problemas

### Demasiados pedidos sin respuesta

- Reduce el retraso del primer envío.
- Activa los recordatorios.
- Comprueba que el horario de los mensajes coincida con las horas de actividad de tus clientes.

### Los pedidos quedan pendientes demasiado tiempo

- Revisa la configuración del retraso de envío.
- Comprueba que la verificación automática esté activada.
- Comprueba que los pedidos sean realmente de pago contra entrega.

### Aumentan las confirmaciones fallidas

- Verifica la calidad de los números de teléfono y el formato del código de país.
- Revisa el uso actual del plan o el saldo.
- Envía una confirmación de prueba a un número que sepas que es válido.

## Preguntas frecuentes

### ¿Akeed cancela automáticamente todos los pedidos sin confirmar?

Solo si activas **Cancelar automáticamente los pedidos sin respuesta** en Configuración, y aun así solo los pedidos que quedaron sin respuesta después de entregarse todos los mensajes y sin que el cliente confirmara ni cancelara. Si no, los pedidos sin respuesta te esperan. Consulta [Reglas de automatización](/docs/automation-rules).

### ¿Los clientes pueden responder después del estado sin respuesta?

Sí, en cualquier momento. Akeed ignora los mensajes que no puede leer como una confirmación o una cancelación. Si Akeed ya canceló el pedido y luego el cliente confirma, el pedido muestra **Confirmó tras cancelar** y pasa a **Requieren tu acción**. Contacta al cliente con **Ir a WhatsApp** o por teléfono. El pedido sigue cancelado hasta que lo cambies en tu tienda.

### ¿Basta con «entregado» para enviar el pedido?

No. Entregado solo significa que el mensaje llegó al cliente. Usa **Confirmado** para enviar con seguridad.

### ¿Qué pasa si WhatsApp no puede entregar al número del cliente?

WhatsApp avisa a Akeed de que el mensaje no se puede entregar, y el pedido pasa a **No entregado en WhatsApp**. Lo encontrarás en la pestaña **No entregado en WhatsApp** y en **Requieren acción**. Akeed cancela el recordatorio, no cuenta el mensaje en tu uso y, en Shopify, etiqueta el pedido con `Akeed: WhatsApp Undeliverable`. Llama al cliente y después confirma o cancela el pedido manualmente.

WhatsApp da la misma respuesta por tres motivos y no dice cuál es: el número no está en WhatsApp, el cliente no aceptó los términos más recientes de WhatsApp o su app de WhatsApp está desactualizada. Por eso puede aparecer aquí un cliente al que tú sí puedes escribir por WhatsApp. Pídele que actualice WhatsApp y acepte sus términos (WhatsApp se lo pide en Ajustes, luego Ayuda). Después, los mensajes de sus próximos pedidos podrán llegarle.

### ¿Qué pasa cuando se agotan las confirmaciones de mi plan o mi saldo?

Los pedidos nuevos se siguen recibiendo, pero sus mensajes quedan con el estado **En espera de envío**, y un aviso rojo en el panel muestra cuántos esperan y qué puedes hacer. No se cobra nada por ellos. En cuanto mejoras tu plan, recargas el saldo o tu cupo se renueva, Akeed los envía automáticamente, empezando por el más antiguo y respetando el retraso de envío y las horas de silencio. Un pedido que espera más de 24 horas no se envía solo: pasa a **Requieren acción**, donde puedes confirmarlo, cancelarlo o reintentarlo.

En un plan de pago de Shopify, el aviso también ofrece un botón de renovación con el nombre de tu plan, por ejemplo **Renovar Basic ahora**. Apruebas de nuevo tu plan actual en Shopify y empieza en el acto un nuevo periodo de 30 días con la asignación completa, así que los pedidos en espera se envían. Los mensajes que quedan del periodo anterior no se acumulan. El mismo botón está en tu plan actual en **Configuración → Plan**.

### ¿Qué es un posible duplicado?

Cuando un pedido nuevo tiene el mismo teléfono y el mismo total que otro pedido de tu tienda de las últimas 24 horas, Akeed lo retiene como **Posible duplicado** en lugar de escribir dos veces al cliente. No se envía ni se cobra nada. Lo encuentras en **Requieren acción**, con el número del pedido anterior al lado. Elige **Enviar confirmación** para enviarlo como siempre, o **Cancelar pedido** para cancelarlo. Queda retenido hasta que elijas. Los pedidos de una importación de archivo no se retienen, porque la importación ya muestra los posibles duplicados antes de enviar.

### ¿Qué puedo hacer con el pedido de un cliente de riesgo?

Antes de que se envíe su mensaje, abre el menú **⋯** del pedido. **Retener** lo deja en **Requieren tu acción** como **Cliente de riesgo**: no se envía ni se cobra nada hasta que decidas. En Shopify, **Pedir depósito** pide un depósito al cliente cuando confirme. Para retener cada pedido nuevo de un cliente de riesgo, activa **Retener los pedidos de clientes de riesgo** en **Configuración › Tiempos y recordatorio**. Un pedido retenido espera hasta que elijas **Enviar confirmación**, **Pedir depósito** o **Cancelar pedido**. Akeed nunca cancela un pedido solo por la etiqueta. Los pedidos que envías tú y los pedidos de prueba no se retienen.

### ¿Dónde se ajustan los tiempos y el recordatorio?

En la sección de automatización de tu configuración.

Consulta también: [Reglas de automatización](/docs/automation-rules)

## Correo para solicitudes de cambio

Si las solicitudes de cambio están activadas y un cliente solicita un cambio, la tarea permanece en Necesita tu acción aunque no tengas mensajes de WhatsApp disponibles o falle una notificación. Akeed programa un único correo inicial a la dirección de notificaciones existente o, si no está disponible, al propietario de la cuenta. Incluye tienda, pedido, origen, hora de la solicitud y un enlace al pedido en el panel con autenticación. No consume mensajes de WhatsApp. No se añaden correos de recordatorio ni avisos de WhatsApp al comerciante.

Shopify recibe la etiqueta Akeed: Change Requested mientras la solicitud está abierta. Se elimina al resolverla o enviar correctamente una confirmación actualizada, conservando las demás etiquetas. Es una advertencia, no un bloqueo de preparación. WooCommerce y EasyOrders mantienen sus ajustes de sincronización y resultados admitidos. Los pedidos independientes conservan el mismo flujo en Akeed sin actualizar una tienda externa. Si falla el correo o la actualización de la tienda, revisa la advertencia y continúa gestionando la solicitud en Akeed.

## Mensajes del cliente

En las confirmaciones de pedidos, selecciona Mensajes para ver los mensajes sin leer de cualquier fecha. El total del pedido aparece en verde si hay mensajes sin leer. Ábrelo para ver los mensajes de texto del cliente. Cada mensaje se asigna a su pedido más reciente, salvo que responda al mensaje de un pedido anterior. Al cerrar, los mensajes visibles se marcan como leídos para toda la tienda. Responder en WhatsApp abre tu propia cuenta. Revisa el borrador antes de enviarlo.

Los propietarios y administradores también pueden responder desde el visor durante las 24 horas posteriores al último mensaje del cliente. La respuesta sale del número al que escribió el cliente y, desde el número de Akeed, empieza con el nombre de tu tienda. Cada respuesta cuenta como un mensaje: en la versión independiente, EGP 1 desde el número de Akeed y EGP 0.50 desde tu propio número. Una respuesta que WhatsApp rechaza no se cobra. Enviar una respuesta marca como leídos los mensajes del pedido. Pasadas 24 horas, usa Responder en WhatsApp.

## Historial del cliente

En las confirmaciones de pedidos aparece la insignia Riesgo alto o Confiable junto a un cliente cuyos pedidos anteriores muestran un patrón claro. Riesgo alto significa que el cliente tiene dos o más pedidos finalizados y dejó al menos tantos cancelados o sin respuesta como pedidos confirmó. Confiable significa que confirmó dos o más pedidos y no es de riesgo alto. Los clientes nuevos, y los que aún no tienen resultado en sus pedidos anteriores, no muestran insignia.

Abre un pedido para ver el detalle: cuántos de los otros pedidos del cliente confirmó, canceló o dejó sin respuesta. Si el cliente tiene dos o más pedidos en otras tiendas de Akeed, también cuentan, y el detalle indica cuántas otras tiendas se incluyen. Solo ves estos totales, nunca los nombres, productos o importes de las otras tiendas. Los pedidos de prueba no cuentan. Los clientes se identifican por número de teléfono.
