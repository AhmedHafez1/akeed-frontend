---
title: Confirmation des commandes
description: Découvrez comment Akeed confirme les commandes COD sur WhatsApp et comment agir sur chaque statut dans votre routine d’expédition quotidienne.
order: 7
slug: order-confirmation
---

## Vue d’ensemble

Akeed vous aide à confirmer les commandes en paiement à la livraison (COD) avant de les expédier.

Lorsqu’une nouvelle commande COD éligible est créée, Akeed envoie au client un message de confirmation WhatsApp, attend sa réponse, puis met à jour le statut de la commande dans votre tableau de bord.

Votre équipe dispose ainsi d’un signal clair : « expédier » ou « retenir ».

Les commandes peuvent venir de Shopify, d’une commande ajoutée à la main ou d’un fichier importé. Après le premier message, elles suivent toutes le même parcours. Consultez [Utiliser Akeed sans Shopify](/docs/standalone-platform) et [Import de commandes en masse](/docs/bulk-order-import).

## Pourquoi c’est important

Les activités COD perdent généralement de l’argent à deux endroits :

- Les commandes expédiées avant que l’intention du client soit vérifiée.
- Les commandes dont la livraison échoue parce que le client ne répond pas.

La confirmation des commandes aide à réduire les deux.

## Comment se déroule le parcours

1. Akeed vérifie si la commande est éligible à la confirmation COD.
2. Akeed envoie un message de confirmation WhatsApp.
3. Le client confirme, annule ou ne répond pas.
4. Akeed met à jour le statut et le reflète dans les vues du tableau de bord.
5. Les règles de relance et d’escalade s’appliquent selon vos paramètres.
6. Sur une boutique connectée, Akeed enregistre la réponse sur la commande : une balise sur Shopify, un statut sur EasyOrders, une note ou un statut annulé sur WooCommerce.

> [!INFO]
> Le parcours de confirmation principal d’Akeed concerne les commandes COD.

## Les statuts et ce qu’il faut faire

| Statut | Signification | Action recommandée |
| --- | --- | --- |
| En attente de démarrage | Importée depuis un fichier et mise en attente. Aucun message n’a encore été envoyé. | Démarrez la confirmation depuis l’écran d’import, ou envoyez de nouveau le fichier si le délai de 24 heures est dépassé. |
| En attente | La vérification existe, mais le premier message n’a pas encore été envoyé. | Patientez un peu, puis vérifiez les réglages de délai si elle reste en attente trop longtemps. |
| Envoyé | Le message a bien été envoyé. | Attendez la réponse du client. |
| Remis | WhatsApp signale la remise du message. | Continuez à surveiller la réponse. |
| Lu | Le client a ouvert le message. | Continuez à surveiller, ou comptez sur la relance automatique. |
| Confirmée | Le client a confirmé la commande. | Traitez-la en priorité. |
| Annulée | Le client a annulé (ou le marchand a annulé faute de réponse). | N’expédiez pas. |
| Sans réponse | Pas de réponse dans le délai d’escalade configuré. | Examinez-la rapidement et appliquez votre politique d’annulation. |
| Non distribué sur WhatsApp | WhatsApp n’a pas pu remettre le message au numéro du client. Akeed n’envoie pas de rappel et ne compte pas ce message dans votre consommation. | Appelez le client, puis confirmez ou annulez la commande manuellement. |
| En attente d’envoi | Les confirmations de votre forfait ou votre solde sont épuisés. Le message n’a pas été envoyé et rien n’est facturé. | Changez de forfait ou rechargez votre solde. Akeed enverra le message automatiquement. |
| Échec | L’envoi a échoué ou a été bloqué. | Vérifiez la qualité du numéro, l’utilisation du forfait ou le solde, et les paramètres. |
| Doublon possible | Le client a passé une autre commande avec le même téléphone et le même total dans les dernières 24 heures. Akeed a retenu celle-ci : rien n’a été envoyé ni facturé. | Comparez-la avec la commande précédente, puis envoyez la confirmation ou annulez la commande. |
| Client à risque | Le client porte le badge À risque et votre boutique met ses commandes en attente. Akeed a mis celle-ci en attente : rien n’a été envoyé ni facturé. | Envoyez la confirmation, demandez un acompte (Shopify) ou annulez la commande. |

## Routine pratique pour le marchand

### 1) Expédier d’abord les commandes confirmées

Faites du statut « Confirmée » votre file d’expédition la plus sûre.

### 2) Examiner chaque jour les commandes sans réponse

Ne laissez pas les commandes sans réponse s’accumuler. Décidez de relancer ou d’annuler selon vos procédures.

### 3) Suivre les envois échoués

Un envoi échoué est un signal opérationnel, pas un simple chiffre du tableau de bord.

## Erreurs fréquentes

| Erreur | Meilleure approche |
| --- | --- |
| Expédier toutes les commandes COD sans attendre le statut | Faites de « confirmées d’abord » votre règle par défaut. |
| Ignorer les commandes sans réponse pendant plusieurs jours | Instaurez un examen quotidien des commandes sans réponse. |
| Désactiver l’automatisation sans solution de repli | Désignez un responsable du suivi manuel avant de désactiver l’automatisation. |
| Prendre « Remis » pour « Confirmée » | Seul le statut « Confirmée » doit décider de l’expédition. |

## Dépannage

### Trop de commandes sans réponse

- Réduisez le délai du premier envoi.
- Activez les rappels de relance.
- Vérifiez que l’heure d’envoi des messages correspond aux heures d’activité de vos clients.

### Les commandes restent en attente trop longtemps

- Vérifiez la configuration du délai d’envoi.
- Assurez-vous que la vérification automatique est activée.
- Assurez-vous que les commandes sont bien éligibles au COD.

### Les confirmations échouées augmentent

- Vérifiez la qualité des numéros de téléphone et le format de l’indicatif du pays.
- Vérifiez l’utilisation actuelle du forfait ou le solde.
- Envoyez une confirmation de test à un numéro que vous savez valide.

## FAQ

### Akeed annule-t-il automatiquement toutes les commandes non confirmées ?

Seulement si vous activez **Annuler automatiquement les commandes sans réponse** dans les réglages, et uniquement pour les commandes restées sans réponse alors que chaque message a été distribué et que le client n’a ni confirmé ni annulé. Sinon, les commandes sans réponse vous attendent. Voir [Règles d’automatisation](/docs/automation-rules).

### Les clients peuvent-ils encore répondre après le statut « Sans réponse » ?

Oui, à tout moment. Akeed ignore un message qu’il ne peut lire ni comme une confirmation ni comme une annulation. Si Akeed a déjà annulé la commande et que le client confirme ensuite, la commande affiche **Confirmée après annulation** et passe dans **À traiter par vous**. Contactez le client avec **Écrire sur WhatsApp** ou par téléphone. La commande reste annulée tant que vous ne la modifiez pas dans votre boutique.

### Le statut « Remis » suffit-il pour expédier ?

Non. « Remis » signifie seulement que le message est parvenu au client. Fiez-vous à **Confirmée** pour expédier en confiance.

### Que se passe-t-il si WhatsApp ne peut pas joindre le numéro du client ?

WhatsApp indique à Akeed que le message ne peut pas être remis, et la commande passe au statut **Non distribué sur WhatsApp**. Vous la retrouvez dans l’onglet **Non distribué sur WhatsApp** et dans **À traiter**. Akeed annule le rappel, ne compte pas ce message dans votre consommation et, sur Shopify, ajoute l’étiquette `Akeed: WhatsApp Undeliverable` à la commande. Appelez le client, puis confirmez ou annulez la commande manuellement.

WhatsApp donne la même réponse pour trois raisons et ne précise pas laquelle : le numéro n’est pas sur WhatsApp, le client n’a pas accepté les dernières conditions de WhatsApp, ou son application WhatsApp n’est pas à jour. Un client que vous joignez vous-même sur WhatsApp peut donc se retrouver ici. Demandez-lui de mettre à jour WhatsApp et d’accepter ses conditions (WhatsApp le lui propose dans Paramètres, puis Aide). Les messages de ses prochaines commandes pourront ensuite lui parvenir.

### Que se passe-t-il quand les confirmations de mon forfait ou mon solde sont épuisés ?

Les nouvelles commandes sont toujours reçues, mais leurs messages attendent avec le statut **En attente d’envoi**, et un bandeau rouge sur le tableau de bord indique combien attendent et ce que vous pouvez faire. Rien n’est facturé pour elles. Dès que vous changez de forfait, rechargez votre solde ou que votre quota est renouvelé, Akeed les envoie automatiquement, de la plus ancienne à la plus récente, en respectant le délai d’envoi et les heures de silence. Une commande qui attend plus de 24 heures n’est pas envoyée d’elle-même : elle passe dans **À traiter**, où vous pouvez la confirmer, l’annuler ou la relancer.

Sur un forfait Shopify payant, le bandeau propose aussi un bouton de renouvellement au nom de votre forfait, par exemple **Renouveler Basic maintenant**. Vous approuvez à nouveau votre forfait actuel dans Shopify, et une nouvelle période de 30 jours démarre aussitôt avec le quota complet : les commandes en attente partent. Les messages restants de l’ancienne période ne sont pas reportés. Le même bouton figure sur votre forfait actuel dans **Paramètres → Forfait**.

### Qu’est-ce qu’un doublon possible ?

Quand une nouvelle commande a le même numéro de téléphone et le même total qu’une autre commande de votre boutique des dernières 24 heures, Akeed la retient comme **Doublon possible** au lieu d’écrire deux fois au client. Rien n’est envoyé ni facturé. Vous la trouvez dans **À traiter**, avec le numéro de la commande précédente à côté. Choisissez **Envoyer la confirmation** pour l’envoyer comme d’habitude, ou **Annuler la commande** pour l’annuler. Elle reste retenue jusqu’à votre choix. Les commandes d’un import de fichier ne sont pas retenues, car l’import affiche déjà les doublons possibles avant l’envoi.

### Que faire de la commande d’un client à risque ?

Avant l’envoi de son message, ouvrez le menu **⋯** de la commande. **Mettre en attente** la garde dans **À traiter par vous** comme **Client à risque** : rien n’est envoyé ni facturé tant que vous n’avez pas choisi. Sur Shopify, **Demander un acompte** demande un acompte au client quand il confirme. Pour mettre en attente chaque nouvelle commande d’un client à risque, activez **Mettre en attente les commandes des clients à risque** dans **Paramètres › Délais et relance**. Une commande en attente patiente jusqu’à ce que vous choisissiez **Envoyer la confirmation**, **Demander un acompte** ou **Annuler la commande**. Akeed n’annule jamais une commande à cause du seul badge. Les commandes que vous envoyez vous-même et les commandes de test ne sont pas mises en attente.

### Où régler les délais et la relance ?

Dans la section d’automatisation de vos paramètres.

Voir aussi : [Règles d’automatisation](/docs/automation-rules)

## E-mail pour les demandes de modification

Lorsqu’un client demande une modification et que cette fonction est activée, la demande reste dans la liste des actions requises, même sans messages WhatsApp disponibles ou si une notification échoue. Akeed programme un seul e-mail initial vers l’adresse de notification existante ou, à défaut, vers le propriétaire du compte. Il indique la boutique, la commande, son origine et la date de la demande, avec un lien vers la commande dans le tableau de bord après connexion. Il ne consomme aucun message WhatsApp. Aucun e-mail de rappel ni alerte WhatsApp au marchand n’est ajouté.

Shopify reçoit le tag Akeed: Change Requested tant que la demande est ouverte. Il est retiré après résolution ou envoi réussi d’une confirmation actualisée, sans supprimer les autres tags. Il s’agit d’un avertissement, pas d’un blocage du traitement. WooCommerce et EasyOrders conservent leurs paramètres de synchronisation et les résultats pris en charge. Les commandes indépendantes suivent le même parcours dans Akeed sans mise à jour d’une boutique externe. En cas d’échec de l’e-mail ou de la mise à jour, consultez l’avertissement et continuez à traiter la demande dans Akeed.

## Messages du client

Dans les confirmations de commande, sélectionnez Messages pour consulter les messages non lus, toutes dates confondues. Le total par commande apparaît en vert si des messages restent à lire. Ouvrez-le pour consulter les messages texte du client. Un message est rattaché à sa commande la plus récente, sauf s’il répond au message d’une commande précédente. À la fermeture, les messages visibles sont marqués comme lus pour toute la boutique. Répondre sur WhatsApp ouvre votre compte. Vérifiez le brouillon avant de l’envoyer.

Les propriétaires et administrateurs peuvent aussi répondre depuis la fenêtre des messages dans les 24 heures suivant le dernier message du client. La réponse part du numéro auquel le client a écrit et, depuis le numéro d’Akeed, commence par le nom de votre boutique. Chaque réponse compte comme un message : en version autonome, EGP 1 depuis le numéro d’Akeed et EGP 0.50 depuis votre propre numéro. Une réponse refusée par WhatsApp n’est pas facturée. Envoyer une réponse marque les messages de la commande comme lus. Après 24 heures, utilisez Répondre sur WhatsApp.

## Historique du client

Dans les confirmations de commande, un badge Risque élevé ou Fiable apparaît à côté d’un client dont les commandes précédentes montrent une tendance claire. Risque élevé signifie que le client a au moins deux commandes terminées et en a laissé au moins autant annulées ou sans réponse qu’il en a confirmé. Fiable signifie qu’il a confirmé deux commandes ou plus et ne présente pas de risque élevé. Les nouveaux clients, et ceux dont les commandes précédentes n’ont pas encore de résultat, n’ont pas de badge.

Ouvrez une commande pour voir le détail : combien des autres commandes du client ont été confirmées, annulées ou laissées sans réponse. Si le client a deux commandes ou plus dans d’autres boutiques Akeed, elles comptent aussi, et le détail indique combien d’autres boutiques sont incluses. Vous ne voyez que ces totaux, jamais les noms, produits ou montants des autres boutiques. Les commandes de test ne sont pas comptées. Les clients sont reconnus par leur numéro de téléphone.
