---
titre: TP6 - RabbitMQ, modèle point à point
sous_titre: Structure des messages, acquittement, répartition, priorité, relance, dead-letter queue, request-reply
entete: TP6 - RabbitMQ point à point
public: apprenant
sommaire: non
meta: Jour 3 matin - durée 2 h 00 - individuel ou binôme
---

# Objectifs

- Déployer RabbitMQ avec Docker Compose et utiliser sa console d'administration.
- Publier des messages **structurés** et les consommer avec **acquittement manuel**.
- Mettre en oeuvre les motifs du point à point : **répartition** entre consommateurs concurrents, **priorité**, **relance temporisée**, **dead-letter queue**, **requête-réponse**.
- Observer les limites de l'**ordre** de traitement.

Notions mobilisées : cours jour 3, parties 7 et 8.

# Démarrage de RabbitMQ

```text
$ docker compose up -d --wait rabbitmq
```

Console d'administration : http://localhost:15672, utilisateur `cours`, mot de passe `cours`. Arrêt en fin de journée : `$ docker compose down`.

# Fichiers fournis

```text
docker-compose.yml               RabbitMQ 4 avec la console d'administration, Kafka (TP7)
tp6-rabbitmq/src/noms.ts         URL de connexion, noms des files, paramètres
tp6-rabbitmq/src/messagerie.ts   squelette : fonctions à implémenter
tp6-rabbitmq/src/demo.ts         outil de lancement des parties dans plusieurs terminaux (voir son en-tête)
```

# Les files à déclarer

| File (constante de `noms.ts`) | Rôle | Arguments |
|---|---|---|
| `FILE_PREPARATION` | commandes à préparer (parties A et B) | durable ; priorités de 0 à `PRIORITE_MAX` |
| `FILE_PAIEMENTS` | paiements à traiter (partie C) | durable ; un message refusé sans remise en file part vers `FILE_ATTENTE` |
| `FILE_ATTENTE` | relance temporisée (partie C) | durable ; aucun consommateur ; ses messages expirent après `DELAI_RELANCE_MS` et retournent dans `FILE_PAIEMENTS` |
| `FILE_DLQ` | paiements définitivement en échec (partie C) | durable |
| `FILE_RPC` | requêtes de calcul de frais de port (partie D) | durable |

Si vous modifiez les arguments d'une file déjà créée, supprimez-la d'abord (console, onglet Queues, bouton Delete) : sinon RabbitMQ refuse la déclaration.

# Travail demandé

## Partie A - Publier, consommer, acquitter (35 min)

1. `declarerTopologie(ch)` déclare les cinq files (tableau ci-dessus).
2. `publier(ch, file, corps, options)` publie un corps JSON avec : message **persistant**, `contentType` JSON, `messageId` unique, `timestamp`, `type` (défaut `commande.a-preparer`), priorité éventuelle, en-tête `x-source` valant `tp6`.
3. `consommer(ch, file, prefetch, traiter)` : acquittement **manuel**, envoyé **après** un traitement réussi ; en cas d'exception du traitement, le message est remis en file.
4. Expériences, avec `demo.ts` dans plusieurs terminaux :
    - publiez 10 messages, observez-les dans la console (onglet Queues, puis Get messages) : propriétés et en-têtes ;
    - lancez deux consommateurs `A` (300 ms par message) et `B` (100 ms), puis publiez 20 messages : notez la répartition ;
    - arrêtez brutalement un consommateur (Ctrl+C) pendant un traitement : que devient le message ? Regardez la propriété `redelivered` du message suivant ;
    - recommencez la répartition avec un prefetch de 10 (troisième paramètre de `consommer` dans `demo.ts`) : que change-t-il ?

## Partie B - Priorité et ordre (15 min)

1. Sans consommateur actif, publiez avec `publier-prio` quatre messages : `b1` (priorité 1), `h1` (9), `b2` (1), `h2` (9). Lancez ensuite un consommateur : notez l'ordre de traitement.
2. Lancez **d'abord** un consommateur, puis publiez les mêmes messages : l'ordre change-t-il ? Pourquoi ?
3. Publiez 20 messages numérotés avec **un** consommateur, puis avec **deux** consommateurs de vitesses différentes : l'ordre de traitement est-il conservé ?

## Partie C - Relance temporisée et dead-letter queue (40 min)

1. `tentatives(msg)` renvoie le numéro de la tentative en cours (1 à la première livraison), en lisant les informations que RabbitMQ ajoute au message à chaque passage par une dead-letter exchange.
2. `consommerPaiements(ch, traiter)` (prefetch 1) :
    - traitement réussi : acquittement ;
    - échec et tentative inférieure à `MAX_TENTATIVES` : le message est refusé **sans** remise en file, donc relancé après `DELAI_RELANCE_MS` grâce à la topologie ;
    - échec à la tentative `MAX_TENTATIVES` : le message est copié dans `FILE_DLQ` avec deux en-têtes supplémentaires, `x-motif` (message de l'erreur) et `x-tentatives`, puis retiré de la file des paiements.
3. Testez avec `demo.ts payer` puis `demo.ts paiement P1 1` (un échec puis un succès) et `demo.ts paiement P2 5` (échecs répétés). Observez les files dans la console pendant les relances.

## Partie D - Requête-réponse (30 min)

1. `servirFraisDePort(ch)` consomme `FILE_RPC`. Pour une requête `{ "poidsKg": p }`, il calcule les frais en centimes : 490 jusqu'à 1 kg inclus, plus 150 par kilogramme **entamé** au-delà de 1 kg. Il répond `{ poidsKg, frais }` dans la file indiquée par la requête, avec le même identifiant de corrélation.
2. `creerClientRpc(ch)` renvoie un objet dont la méthode `demanderFraisDePort(poidsKg, delaiMs)` envoie une requête et renvoie une `Promise` de la réponse. Utilisez la pseudo-file **direct reply-to**. Plusieurs requêtes peuvent être en cours en même temps sur le même client. Sans réponse après `delaiMs` (2 000 ms par défaut), la promesse est rejetée avec une erreur dont le message est `pas de réponse`.

# Critères de réussite

| N° | Observation | Résultat attendu |
|---|---|---|
| 1 | message publié, lu dans la console | `content_type` JSON, `delivery_mode` 2, `message_id` présent, en-tête `x-source` |
| 2 | 10 messages, 2 consommateurs de même vitesse, prefetch 1 | chacun en traite au moins 3, total 10 |
| 3 | consommateur arrêté sans acquitter | le message est redistribué, `redelivered` vaut `true` |
| 4 | `b1`, `h1`, `b2`, `h2` publiés sans consommateur | ordre de traitement : `h1`, `h2`, `b1`, `b2` |
| 5 | 20 messages, un seul consommateur | traités dans l'ordre 1 à 20 |
| 6 | paiement qui échoue une fois | tentatives 1 puis 2, succès au moins 500 ms après la première tentative |
| 7 | paiement qui échoue toujours | tentatives 1, 2, 3, puis message dans `paiements.dlq` avec `x-motif` |
| 8 | trois requêtes simultanées de 0,5 kg, 2 kg et 3,2 kg | frais : 490, 640 et 940 |
| 9 | requête sans serveur de frais démarré, délai 300 ms | rejet « pas de réponse » |

# Livrables

Dans `tp6-rabbitmq/` : le code ; `REPONSES.md` (observations des parties A et B, réponses aux questions) ; `USAGE-IA.md`.

# Questions (REPONSES.md)

1. Avec acquittement automatique au lieu de manuel, que se passe-t-il au critère 3 ? Quelle garantie de livraison obtient-on dans chaque cas ?
2. Pourquoi ne pas relancer en remettant simplement le message en file (`nack` avec remise) ? Décrivez ce qui arriverait au paiement `P2`.
3. Vos files sont classiques. Qu'apporteraient des files quorum, et quelles différences de comportement faudrait-il vérifier dans la documentation de votre version (priorités, limite de livraisons) ?
4. Comparez le requête-réponse de la partie D avec un appel REST : couplage temporel, comportement si le serveur est arrêté, latence.
5. Le message copié dans la DLQ et l'acquittement du message d'origine ne sont pas atomiques. Quel est le risque, et est-il acceptable ici ?
