---
title: Utiliser Akeed sans Shopify
description: Confirmez sur WhatsApp les commandes en paiement à la livraison de n’importe quelle boutique. Connectez WooCommerce ou EasyOrders, ajoutez des commandes à la main ou importez un fichier, puis payez par message avec un solde prépayé.
order: 2
slug: standalone-platform
---

## Vue d’ensemble

**Akeed — l’infrastructure de confirmation COD pour les marchands.**

Akeed n’est pas réservé à Shopify. Si vous vendez sur les réseaux sociaux, sur une place de marché, sur une autre plateforme ou à partir d’une feuille de calcul, vous pouvez utiliser Akeed de façon autonome. Vous ajoutez vos commandes en paiement à la livraison (COD) dans Akeed, Akeed confirme chacune d’elles auprès du client sur WhatsApp, et vous voyez le résultat dans votre tableau de bord.

C’est ce qu’on appelle l’utilisation **autonome** d’Akeed. Le parcours de confirmation est le même que sur Shopify. Seules changent la façon dont les commandes arrivent et la façon dont vous payez.

> [!INFO]
> Akeed sert à confirmer les commandes COD. Il n’envoie pas de message de confirmation pour les commandes déjà payées en ligne.

## À qui s’adresse-t-il

- Aux marchands qui vendent sur Instagram, Facebook, WhatsApp ou via un centre d’appels.
- Aux marchands qui reçoivent des commandes d’une place de marché, d’un site web ou d’une plateforme à laquelle Akeed ne se connecte pas encore.
- Aux équipes qui tiennent leurs commandes COD dans Excel ou Google Sheets.

## Deux façons d’ajouter des commandes

| Façon | Idéale pour | Où |
| --- | --- | --- |
| Vérifier une commande | Une seule commande, ou un test rapide. | **Vérifier une commande** dans le tableau de bord. |
| Importer depuis un fichier | Plusieurs commandes à la fois depuis un fichier CSV ou Excel. | **Importer depuis un fichier** dans la barre supérieure. Consultez [Import de commandes en masse](/docs/bulk-order-import). |

Les deux façons envoient la même confirmation WhatsApp et appliquent les mêmes règles de relance et d’absence de réponse. Les commandes importées apparaissent dans votre liste **Confirmations** avec toutes les autres.

Si vous avez votre propre site web ou système de commandes, il peut aussi envoyer les commandes à Akeed automatiquement. Consultez [API serveur](/docs/server-api).

## Connecter plutôt une boutique

Si votre boutique fonctionne avec WooCommerce ou EasyOrders, vous n’ajoutez pas les commandes vous-même. Choisissez la plateforme à l’inscription, approuvez la connexion une seule fois, et chaque nouvelle commande COD arrive toute seule dans Akeed. Akeed enregistre aussi la réponse du client sur la commande dans votre boutique. Consultez [Connecter WooCommerce](/docs/woocommerce) et [Connecter EasyOrders](/docs/easyorders).

Un compte reçoit ses commandes d’une seule source. Un compte connecté à une boutique n’utilise ni **Vérifier une commande**, ni l’import de fichier, ni l’API serveur.

> [!INFO]
> Seuls les propriétaires et les administrateurs peuvent ajouter ou importer des commandes. Les lecteurs peuvent voir les commandes et les résultats, mais ne peuvent rien modifier.

## Configuration en trois étapes

1. **Créez votre compte.** Inscrivez-vous et validez votre adresse e-mail.
2. **Configurez votre boutique.** Saisissez le nom de votre boutique et votre propre numéro WhatsApp. Akeed écrit aux clients depuis son numéro WhatsApp officiel : vous n’avez donc pas besoin de connecter un numéro.
3. **Essayez le message.** Akeed envoie une confirmation de test gratuite à votre propre numéro pour que vous voyiez ce que voient les clients. Vous pouvez passer cette étape.

Vous êtes alors en service. Ajoutez votre première commande ou importez un fichier.

Les nouveaux comptes autonomes démarrent avec ces réglages par défaut : le premier message part immédiatement, une relance part au bout de 2 heures, et une commande sans réponse est marquée **Sans réponse** 12 heures après la relance. Les heures de silence sont désactivées, donc les messages partent à toute heure. Activez-les pour les retenir de 22:00 à 09:00. Vous pouvez les modifier dans les paramètres. Consultez [Règles d’automatisation](/docs/automation-rules).

## Fonctionnement de votre solde

Avec un compte autonome, vous rechargez votre solde en livres égyptiennes et payez par message envoyé. Il n’y a pas de forfait mensuel.

| Règle | Détails |
| --- | --- |
| Un message | Un message WhatsApp depuis le numéro d’Akeed coûte **1 EGP**. Depuis votre propre numéro WhatsApp Business, il coûte **0,5 EGP**. |
| Relances | Un rappel à un client qui n’a pas répondu compte comme un message supplémentaire au même tarif. |
| Envois échoués | Si WhatsApp n’accepte pas un message, son coût est automatiquement recrédité sur votre solde. |
| Messages offerts | Les nouveaux comptes reçoivent **40 messages offerts** une seule fois, sans carte bancaire. Votre solde est affiché dans l’application. |
| Prix | Un message et sa relance depuis le numéro d’Akeed coûtent 2 EGP au total. |
| Pas d’abonnement | Vous payez uniquement quand vous rechargez votre solde. Il n’y a aucun prélèvement mensuel. |

### Recharger votre solde

Ouvrez **Facturation et solde**, choisissez un montant et passez au paiement. Vous pouvez recharger entre 100 et 5 000 EGP à la fois, par paliers de 50 EGP. Par exemple, 500 EGP couvrent 500 messages depuis le numéro d’Akeed. Payez via **Paymob** par carte ou avec Vodafone Cash. Le tarif affiché sur la page de facturation s’applique.

Les recharges plus importantes ajoutent des messages bonus : 4 % dès 500 EGP, 8 % dès 1 000 EGP, 10 % dès 2 000 EGP et 12 % à 5 000 EGP. Par exemple, 1 000 EGP ajoutent 80 messages bonus. La page de facturation affiche le bonus avant le paiement. Si une recharge est remboursée, son bonus est aussi retiré.

Akeed ne demande ni ne conserve jamais les données de votre carte ou de votre portefeuille électronique. Le montant est ajouté à votre solde dès que Paymob confirme le paiement.

> [!WARNING]
> Lorsque votre solde est épuisé, les nouvelles confirmations s’arrêtent jusqu’à ce que vous le rechargiez. Surveillez votre solde avant de lancer un gros import.

## Ce qui diffère de Shopify

| | Shopify | WooCommerce ou EasyOrders | Autonome |
| --- | --- | --- | --- |
| Comment arrivent les commandes | Automatiquement depuis votre boutique. | Automatiquement depuis votre boutique. | Vous les ajoutez, une par une, depuis un fichier ou depuis votre serveur. |
| Où apparaissent les résultats | Dans votre tableau de bord Akeed et sur votre commande Shopify. | Dans votre tableau de bord Akeed et sur la commande dans votre boutique. | Dans votre tableau de bord Akeed. |
| Comment vous payez | Un forfait mensuel facturé par Shopify. | Un solde prépayé rechargeable via Paymob. | Un solde prépayé rechargeable via Paymob. |

Pour les commandes que vous ajoutez vous-même, Akeed ne modifie rien dans un autre système. Fiez-vous au statut de votre tableau de bord pour décider quoi expédier.

## Erreurs fréquentes

| Erreur | Meilleure approche |
| --- | --- |
| Lancer un gros import avec un solde bas | Vérifiez d’abord votre solde. Akeed démarre seulement si votre solde couvre toutes les commandes de l’import. |
| Expédier avant la confirmation du client | Expédiez d’abord les commandes au statut **Confirmée**. |
| Oublier le coût des relances | Prévoyez jusqu’à 2 EGP par commande depuis le numéro d’Akeed. |
| S’attendre à ce que les commandes payées en ligne soient confirmées | Seules les commandes COD sont confirmées. |

## FAQ

### Faut-il une boutique Shopify ?

Non. Les comptes autonomes n’ont besoin ni de Shopify ni d’aucune autre plateforme.

### Akeed est-il différent pour les boutiques Shopify ?

Les boutiques Shopify installent Akeed depuis Shopify, reçoivent les commandes automatiquement et utilisent un forfait mensuel facturé par Shopify. Les autres marchands créent un compte, connectent une boutique WooCommerce ou EasyOrders ou ajoutent leurs propres commandes, puis paient par message avec un solde prépayé.

### Faut-il son propre compte WhatsApp Business ?

Non. Par défaut, Akeed envoie les confirmations depuis son numéro WhatsApp officiel. Vous pouvez aussi connecter votre propre numéro WhatsApp Business pour que les clients reçoivent les confirmations depuis le numéro de votre entreprise, le numéro d’Akeed restant disponible en secours. Consultez [Utiliser votre propre numéro WhatsApp](/docs/own-whatsapp-number).

### Mon équipe peut-elle partager un compte ?

Oui. Les propriétaires et les administrateurs peuvent ajouter et importer des commandes. Les lecteurs ont un accès en lecture seule.

## Guides associés

- [Connecter WooCommerce](/docs/woocommerce)
- [Connecter EasyOrders](/docs/easyorders)
- [Import de commandes en masse](/docs/bulk-order-import)
- [API serveur](/docs/server-api)
- [Premiers pas](/docs/getting-started)
- [Confirmation des commandes](/docs/order-confirmation)
- [FAQ générale](/docs/general-faq)
