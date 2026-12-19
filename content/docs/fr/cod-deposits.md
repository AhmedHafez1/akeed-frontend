---
title: Acomptes sur paiement à la livraison
description: Demandez un acompte aux commandes en paiement à la livraison confirmées, vérifiez le reçu et expédiez avec le bon montant à encaisser.
order: 13
slug: cod-deposits
---

## Présentation

Quand un client confirme une commande en paiement à la livraison, Akeed peut lui demander sur WhatsApp de payer un acompte par InstaPay ou virement vers un portefeuille et d’envoyer le reçu. La commande attend que vous vérifiiez le reçu : vous n’expédiez que des commandes déjà payées en partie.

Akeed n’encaisse ni ne vérifie l’argent. Vérifiez toujours que l’acompte est arrivé sur votre propre compte avant de l’accepter. Les boutiques Shopify avec Basic, Pro ou Scale peuvent utiliser les acomptes. Les boutiques qui les avaient déjà activés avec Starter les conservent tant qu’elles gardent ce forfait.

## Activer les acomptes

1. Ouvrez **Paramètres › Acompte**.
2. Cochez **Demander un acompte après la confirmation du client**.
3. Choisissez **Montant fixe** ou **Pourcentage du total de la commande**, puis saisissez le montant. Ajoutez un **Total minimum de la commande** si les petites commandes doivent passer sans acompte.
4. Saisissez le **Nom du titulaire du compte** et un **Lien InstaPay**, un numéro de portefeuille ou les deux.
5. Choisissez le délai de paiement sous **Marquer comme impayée après**.
6. Vérifiez l’**Aperçu du message** : c’est le message exact que reçoit le client.
7. Cliquez sur **Enregistrer**.

Sous **Demander un acompte à**, choisissez **Toutes les commandes** ou **Clients à risque uniquement**. Avec **Clients à risque uniquement**, les clients portant le badge Fiable ou sans badge confirment sans acompte. Vous pouvez toujours demander un acompte pour une commande pas encore envoyée, depuis son menu **⋯**.

## Vérifier un reçu

Quand le client envoie un reçu, la commande affiche **Reçu à vérifier** dans **À traiter par vous**. Cliquez sur **Reçus à vérifier** pour ne voir que ces commandes, puis sur **Vérifier** sur une commande.

- **Acompte reçu** : l’argent est arrivé sur votre compte. Akeed confirme la commande et calcule le montant à encaisser.
- **Demander un nouveau reçu** : le reçu est erroné ou illisible. Akeed demande un nouveau reçu au client sur WhatsApp.
- **Ignorer l’acompte** : confirmez la commande sans acompte. Le client paie le total à la livraison.

Les détails de la commande affichent le total, l’acompte et le montant à encaisser à côté du reçu. Cliquez sur le reçu pour le voir en taille réelle. Les reçus sont supprimés après 30 jours.

## Tags Shopify et vue enregistrée

Akeed garde un tag d’acompte sur la commande Shopify, pour que votre équipe voie où elle en est sans ouvrir Akeed :

- `Akeed: Waiting for deposit` : le client a confirmé et n’a pas encore envoyé de reçu.
- `Akeed: Receipt to review` : un reçu vous attend.
- `Akeed: Deposit Not Paid` : le délai est passé sans reçu.
- `Akeed: Deposit Received` : vous avez accepté l’acompte.

`Akeed: Verified` n’est ajouté qu’une fois l’acompte réglé et le montant à encaisser prêt. Déclenchez l’expédition sur `Akeed: Verified`, pas sur la création de la commande.

Pour lister dans Shopify les commandes qui attendent un acompte :

1. Ouvrez **Orders** dans l’administration Shopify.
2. Filtrez par **Tagged with** `Akeed: Receipt to review` (ou un autre tag d’acompte).
3. Cliquez sur **Save as** et nommez la vue, par exemple **Acomptes à vérifier**.

## Vérifier le montant avant d’expédier

### Quand Akeed met à jour la commande

Avec **Déduire l’acompte de la commande Shopify** coché, Akeed modifie la commande Shopify après votre acceptation : le reste à payer baisse du montant de l’acompte. Vérifiez le solde dû de la commande dans Shopify avant d’expédier : c’est ce que le livreur encaisse. Si la modification échoue, la commande affiche **Échec de la mise à jour Shopify** ; cliquez sur **Réessayer**.

### Quand vous utilisez votre propre outil d’expédition

Option de déduction désactivée, Akeed ne modifie pas la commande. Akeed affiche à la place **Confirmez le montant à encaisser** :

1. Ouvrez la commande dans Akeed et cliquez sur **Copier** à côté de **Montant à encaisser**.
2. Saisissez ce montant là où votre livreur ou votre application d’expédition lit le montant à encaisser.
3. De retour dans Akeed, cochez la case et cliquez sur **Confirmer le montant à encaisser**.

Akeed écrit aussi le total, l’acompte et le montant à encaisser dans le champ de commande Shopify `akeed.cod_deposit`, pour les applications d’expédition qui le lisent.

## Commandes impayées

Quand le délai passe sans reçu, la commande affiche **Acompte non payé** dans **À traiter par vous**.

- Par défaut, c’est vous qui décidez : ouvrez la commande et cliquez sur **Annuler la commande**, ou attendez le reçu.
- Avec **Annuler automatiquement les commandes impayées** coché, Akeed annule la commande dans Shopify à l’expiration du délai.

## Messages et facturation

La demande d’acompte remplace le message de remerciement et utilise 1 message. Chaque réponse d’acompte, comme **Reçu bien reçu** ou **Acompte confirmé**, utilise aussi 1 message. Demander un nouveau reçu utilise 1 message.
