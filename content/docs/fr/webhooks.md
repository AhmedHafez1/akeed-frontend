---
title: Webhooks
description: Recevez sur votre serveur la réponse du client dès qu’il confirme ou annule une commande sur WhatsApp.
order: 6
slug: webhooks
---

## Présentation

Un webhook informe votre serveur de la réponse du client. Quand le client confirme ou annule sur WhatsApp, Akeed envoie une requête HTTPS signée à l’adresse de votre choix, pour que votre système expédie ou bloque la commande sans ouvrir le tableau de bord.

**Le client répond sur WhatsApp → Akeed enregistre la réponse → requête signée vers votre serveur → votre système met à jour la commande**

[Ouvrir le guide complet pour les développeurs (en anglais)](/en/docs/webhooks)

> [!INFO]
> Les webhooks sont disponibles pour les comptes autonomes et couvrent les commandes de toutes origines : [Server API](/docs/server-api), import, boutique connectée ou tableau de bord.

## Configuration

1. Ouvrez **Paramètres → Webhooks**.
2. Saisissez l’URL de réception. Elle doit commencer par `https://` et être joignable depuis internet.
3. Choisissez les événements : **Commande confirmée**, **Commande annulée** ou les deux, puis sélectionnez **Enregistrer**.
4. Le **secret de signature** n’apparaît qu’une seule fois. Copiez-le et transmettez-le à votre développeur de façon sûre.
5. Sélectionnez **Envoyer un test** pour vérifier que votre serveur reçoit les requêtes.

> [!WARNING]
> Le secret de signature prouve que la requête vient d’Akeed. Gardez-le uniquement sur le serveur et, s’il fuite, sélectionnez **Changer le secret**.

## Ce qu’il faut savoir

| Question | Réponse |
| --- | --- |
| Quand un événement est-il envoyé ? | Seulement quand le client lui-même répond sur WhatsApp. Vos modifications dans le tableau de bord n’envoient pas d’événement. |
| Que contient la requête ? | L’identifiant de la commande dans votre système, son statut et l’heure de la réponse. Ni nom, ni téléphone, ni adresse, ni montant. |
| Et si mon serveur est arrêté ? | Akeed réessaie jusqu’à 8 fois en 24 heures. |
| Un événement peut-il arriver deux fois ? | Oui. Chaque événement a un identifiant fixe : votre système doit ignorer un identifiant déjà traité. |
| Où suivre les envois ? | Dans **Envois récents**, sur le même écran. |

## Guides associés

- [Guide complet pour les développeurs (en anglais)](/en/docs/webhooks)
- [Server API](/docs/server-api)
- [Confirmation des commandes](/docs/order-confirmation)
