---
titre: Corrigé TP6 - RabbitMQ point à point
sous_titre: Solution de référence testée sur RabbitMQ 4.4.1, observations attendues, réponses aux questions
entete: Corrigé TP6
public: formateur
sommaire: non
meta: Document formateur - ne pas distribuer
---

# Résultat de la solution de référence

`npx tsx tp6-rabbitmq/verifier.ts` (RabbitMQ 4.4.1 dans Docker) : **9 contrôles sur 9**. Observations : répartition 5 et 5 entre deux consommateurs de même vitesse ; relance réussie 503 à 504 ms après la première tentative ; priorités `h1, h2, b1, b2` ; ordre 1 à 20 avec un seul consommateur.

# Deux pièges réels rencontrés pendant la préparation

::: attention
**Erreur 541 à la connexion.** Avec RabbitMQ 4.4, déclarer une file `durable: false` non exclusive ferme la connexion : `INTERNAL_ERROR - Feature transient_nonexcl_queues is deprecated`. La fiche impose donc des files durables. Un apprenant qui déclare une file temporaire non exclusive rencontrera l'erreur.
:::

::: attention
**Erreur 406 « reply consumer already set ».** Avec direct reply-to, un canal ne peut porter qu'**un** consommateur de `amq.rabbitmq.reply-to`. Une implémentation naïve qui démarre un consommateur par requête échoue dès la deuxième requête simultanée. Le bon motif : un consommateur unique par client et une table des requêtes en attente indexée par `correlationId` (c'est pourquoi la fiche demande `creerClientRpc`).
:::

# Observations attendues (parties A et B)

| Expérience | Observation |
|---|---|
| propriétés dans la console | `content_type: application/json`, `delivery_mode: 2`, `message_id`, `timestamp`, `type`, en-tête `x-source` |
| A (300 ms) et B (100 ms), prefetch 1, 20 messages | mesuré : A 5, B 15, en 1,5 s ; ordre de fin de traitement `2 3 1 4 6 7 5 8...` |
| même expérience avec prefetch 10 | mesuré : A 10, B 10, en 0,3 s : chaque consommateur reçoit 10 messages d'avance **et les traite en parallèle**, car le gestionnaire est asynchrone et amqplib n'attend pas sa fin avant de remettre le message suivant. Le prefetch borne donc aussi la **concurrence** dans un consommateur Node.js. Point à faire découvrir : c'est contre-intuitif pour qui vient de Java |
| arrêt brutal d'un consommateur | le message en cours revient dans la file, `redelivered: true` |
| priorités, consommateur lancé après la publication | `h1`, `h2`, `b1`, `b2` |
| priorités, consommateur déjà actif (messages publiés à 100 ms d'intervalle) | mesuré : `b1, h1, b2, h2`, l'ordre de publication : aucun message n'attend dans la file |
| 20 messages, 2 consommateurs de vitesses différentes | ordre de **fin de traitement** non conservé (voir la première ligne) ; l'ordre de remise, lui, est conservé |

# Points clés de la solution

- La relance repose sur la topologie : `paiements` a pour dead-letter `paiements.attente`, qui a un TTL de 500 ms et pour dead-letter `paiements`. Un `nack(msg, false, false)` envoie le message en attente ; à expiration, il revient.
- Le nombre de tentatives se lit dans `x-death` : l'entrée `{ queue: 'paiements', reason: 'rejected' }` a un champ `count` qui compte les refus. Tentative = `count + 1`. (L'entrée `{ queue: 'paiements.attente', reason: 'expired' }` compte les expirations.)
- Copie dans la DLQ avec `x-motif` et `x-tentatives`, puis `ack` de l'original.
- Request-reply : consommation de `amq.rabbitmq.reply-to` en `noAck: true` **avant** de publier, sur le même canal ; `expiration` sur la requête pour qu'une requête abandonnée ne soit pas traitée tard.
- Frais : `poidsKg <= 1 ? 490 : 490 + Math.ceil(poidsKg - 1) * 150`. Exemples : 0,5 kg donne 490 ; 2 kg, 640 ; 3,2 kg, 490 + 3 x 150 = 940.

# Code de référence

<<< ref/tp6-rabbitmq/src/messagerie.ts

# Réponses aux questions

1. En acquittement **automatique**, le message est considéré comme traité dès sa remise : l'arrêt du consommateur le **perd** (au plus une fois). En acquittement **manuel après traitement**, il est relivré (au moins une fois), avec un risque de doublon si le traitement a eu lieu avant l'arrêt.
2. Remettre en file renvoie le message **immédiatement** au même consommateur ou à un autre : aucune attente pour laisser la banque revenir, consommation de ressources en boucle, et `P2` (qui échoue toujours) tournerait **indéfiniment** en bloquant une partie de la capacité (message empoisonné). Remarque : les files quorum limitent par défaut le nombre de livraisons (20 depuis RabbitMQ 4.0), mais depuis la 4.3 un `nack` avec remise en file n'est plus compté, seul un `reject` l'est (documentation RabbitMQ, files quorum).
3. Files **quorum** : réplication sur plusieurs noeuds (Raft), tenue aux pannes d'un noeud, limite de livraisons et compteur `x-delivery-count`. A vérifier dans la documentation de la version : priorités (deux niveaux internes avant la 4.3, 32 niveaux stricts depuis la 4.3, `x-max-priority` ignoré), comptage de la limite de livraisons modifié en 4.3, absence de certaines fonctions des files classiques.
4. Le request-reply sur files **découple** : le client peut publier même si le serveur est arrêté (la requête attend dans la file, jusqu'à son expiration) et plusieurs serveurs se répartissent les requêtes. Mais le client attend toujours une réponse : couplage temporel « adouci » seulement. Latence plus élevée qu'un appel REST direct (deux passages par le broker). Si le serveur est arrêté, REST échoue immédiatement, le request-reply expire au délai du client.
5. Si le processus s'arrête **après** la copie dans la DLQ et **avant** l'acquittement, l'original est relivré : il repassera par une tentative et pourra apparaître **deux fois** dans la DLQ. Acceptable ici (la DLQ est examinée par un humain, et le doublon se repère par `messageId`) ; sinon, utiliser les confirmations de publication et attendre la confirmation de la copie avant d'acquitter, ce qui réduit la fenêtre sans la supprimer.

# Erreurs fréquentes

| Symptôme | Cause |
|---|---|
| erreur 406 `PRECONDITION_FAILED - inequivalent arg` | file existante redéclarée avec d'autres arguments : la supprimer |
| erreur 541 `transient_nonexcl_queues` | file non durable et non exclusive |
| messages perdus au redémarrage du conteneur | messages non `persistent` ou files non durables |
| relance immédiate en boucle | `nack(msg, false, true)` au lieu de `false` |
| tentative toujours égale à 1 | lecture de `x-death` sur la mauvaise entrée ou absence de dead-letter |
| deuxième requête RPC qui ferme le canal | deux consommateurs direct reply-to sur le même canal |
| priorités sans effet | file créée sans `x-max-priority`, ou consommateur plus rapide que le producteur |

# Grille d'observation formative (non notée)

| Critère | Acquis | En cours | Non acquis |
|---|---|---|---|
| Topologie déclarée, messages structurés et persistants | | | |
| Acquittement manuel, prefetch compris (expérience A/B) | | | |
| Relance temporisée et DLQ fonctionnelles | | | |
| Request-reply corrélé, délai maximal | | | |
| Observations sur la priorité et l'ordre expliquées | | | |
| `USAGE-IA.md` | | | |
