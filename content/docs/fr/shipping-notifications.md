---
title: Notifications d’expédition
description: Envoyez un message WhatsApp quand une commande Shopify est expédiée, puis agissez selon la réponse du client.
order: 8
slug: shipping-notifications
---

## Vue d’ensemble

Quand vous expédiez une commande en paiement à la livraison, Akeed peut envoyer un message WhatsApp au client. Le message indique que la commande est en route, demande au client de préparer le montant en espèces et de garder son téléphone allumé pour le livreur, inclut le numéro de suivi si vous l’ajoutez, et propose trois boutons, **Je la recevrai**, **Je serai absent(e)** et **Changer d’adresse**, suivis d’un bouton **Suivre la commande**.

Les boutiques Shopify avec Pro ou Scale peuvent utiliser les notifications d’expédition. Les boutiques qui les avaient déjà activées avec Starter les conservent tant qu’elles gardent ce forfait.

## L’activer

1. Ouvrez **Paramètres › Expédition**.
2. Cochez **Envoyer un message quand une commande est expédiée**.
3. Dans **Quand l’envoyer**, choisissez ce qui marque une commande comme expédiée.
4. Cliquez sur **Enregistrer**.

## Quand le message est envoyé

- **Quand je traite la commande**. Akeed envoie le message quand vous traitez la commande dans Shopify.
- **Quand j’ajoute une balise**. Ajoutez jusqu’à 10 balises que vous utilisez déjà, comme `Shipped`. Akeed envoie le message quand l’une d’elles est ajoutée à la commande.

Chaque commande reçoit un seul message d’expédition, la première fois que l’un des deux arrive. Les balises d’Akeed, comme `Akeed: Verified`, ne comptent jamais.

Le message part pour les commandes en paiement à la livraison reçues par Akeed. Les commandes de test, les commandes annulées et celles de plus de 30 jours sont ignorées.

## La colonne Expédition

La liste de vos commandes affiche un mot par commande dans la colonne **Expédition**. La colonne **Statut** garde le résultat de la confirmation, par exemple **Confirmée**.

| Ce que vous voyez | Ce que cela veut dire |
| --- | --- |
| **Envoyé** | Le message est parti. Survolez le mot pour voir s’il a été distribué ou lu. |
| **Recevra** | Le client a appuyé sur **Je la recevrai**. |
| **Absent** | Le client a appuyé sur **Je serai absent(e)**. Contactez-le. |
| **Changer d’adresse** | Le client a demandé à changer d’adresse. Contactez-le. |
| **Non distribué sur WhatsApp** | Le client n’a pas de numéro de téléphone, ou le numéro n’est pas sur WhatsApp. |
| **Échec de l’envoi** | Quelque chose a bloqué le message. Survolez le mot pour voir pourquoi. |
| **Non envoyé** | La commande a plus de 30 jours ou a été annulée. |

Après un clic sur **Marquer comme traité**, le mot reste en gris. Survolez-le pour voir quand il a été traité.

Ouvrez une commande pour voir pourquoi le message est parti, son suivi et la réponse du client.

## Pourquoi un message n’est pas parti

| Raison | Que faire |
| --- | --- |
| Aucun numéro de téléphone | Contactez le client autrement. |
| Le numéro n’est pas sur WhatsApp | Appelez le client. |
| Plus aucun message dans votre forfait | Choisissez un forfait plus grand, ou attendez la période suivante. |
| WhatsApp n’a pas pu le distribuer | Contactez le client directement. |
| Pas encore disponible dans cette langue | Le message dans cette langue attend l’approbation de WhatsApp. |
| Commande de plus de 30 jours | Rien à faire. |
| Commande annulée | Rien à faire. |

## Bouton Suivre la commande

**Suivre la commande** ouvre la page de suivi de votre transporteur quand l’expédition a un lien de suivi, ou quand Akeed reconnaît le transporteur et le numéro de suivi. Sinon, il ouvre une courte page Akeed avec le nom de votre boutique, le numéro de commande, le transporteur et le numéro de suivi à copier. Elle n’affiche jamais l’adresse ni le téléphone du client.

## Réponses du client

Quand le client appuie sur **Je serai absent(e)** ou **Changer d’adresse**, la commande passe dans **À traiter par vous**. Contactez le client, organisez la livraison avec votre transporteur, puis cliquez sur **Marquer comme traité** dans le menu **⋯** de la commande ou dans son détail.

**Je la recevrai** ne demande rien de votre part. Si les messages de remerciement sont activés, Akeed remercie le client pour sa réponse.

Une commande dont le message n’a pas atteint le client apparaît aussi dans **À traiter par vous**, avec **Non distribué sur WhatsApp** dans la colonne **Expédition**. Appelez le client, puis cliquez sur **Marquer comme traité**.

Seuls le propriétaire de la boutique et les administrateurs peuvent marquer une réponse comme traitée.

## Facturation

Chaque message d’expédition utilise 1 message de votre forfait, comme une confirmation. Si vous envoyez depuis votre propre numéro WhatsApp, les messages de votre numéro sont utilisés en premier. Quand votre forfait n’a plus de messages, le message d’expédition n’est pas envoyé.
