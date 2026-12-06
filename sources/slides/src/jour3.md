<!-- jour: Jour 3 - Messages, RabbitMQ, Kafka, garanties -->
# Communication interservices
<!-- titre -->
Jour 3 : systèmes de messages, point à point avec RabbitMQ, publish/subscribe avec Kafka, garanties de livraison

8h30-12h00 et 13h00-16h30
---
# Programme du jour
| Horaire | Contenu |
|---|---|
| 8h30-9h30 | principes, structure des messages, comparatif des systèmes |
| 9h30-10h00 | modèle file et architecture RabbitMQ |
| 10h00-12h00 | TP6 : RabbitMQ point à point |
| 13h00-13h45 | publish/subscribe et architecture Kafka |
| 13h45-15h15 | TP7 : Kafka et pannes |
| 15h15-16h00 | garanties de livraison |
| 16h00-16h30 | synthèse et bilan |
---
# Démarrer les brokers
```text
$ docker compose up -d --wait
$ docker compose ps
```
- RabbitMQ : `localhost:5672`, console http://localhost:15672 (`cours` / `cours`)
- Kafka : `localhost:9092`, mode KRaft
---
# Partie 7 - Les systèmes orientés messages
<!-- section -->
Broker, structure d'un message, protocoles, comparatif, choix
---
# Le broker
```flux Producteurs et consommateurs ne se connaissent pas
Producteur 1 -> Broker ; Producteur 2 -> Broker ; Broker -> Consommateur A ; Broker -> Consommateur B
```
- Découplage **temporel** et de **localisation**
- **Lissage** de charge, passage à l'échelle, persistance
- En contrepartie : infrastructure, cohérence à terme, doublons, désordre
---
# Structure d'un message
| Propriété | Rôle |
|---|---|
| `message-id` | unicité, détection des doublons |
| `correlation-id` | relier réponse et requête |
| `reply-to` | où répondre |
| `timestamp`, `type`, `content-type` | date, nature, format |
| `delivery-mode`, `priority`, `expiration` | persistance, ordre, durée de vie |
| clé (Kafka) | partition, donc ordre |

Corps : octets opaques pour le broker. **Commande** (fais ceci) ou **événement** (ceci s'est produit).
---
# Protocoles
| Protocole ou API | Nature | Utilisé par |
|---|---|---|
| AMQP 0-9-1 | binaire, échanges et files | RabbitMQ |
| AMQP 1.0 | norme OASIS et ISO, distincte | Artemis, Azure Service Bus, RabbitMQ 4 |
| MQTT | pub/sub léger, QoS 0, 1, 2 | objets connectés |
| JMS / Jakarta Messaging | **API Java**, pas un protocole | serveurs d'application |
| Kafka | binaire propre | Kafka |
| HTTP | API en ligne | SQS, SNS |
---
# Les principaux systèmes
| Système | Modèle | Conservation | Ordre | Cas d'usage |
|---|---|---|---|---|
| RabbitMQ | files, échanges | jusqu'à l'acquittement | par file | tâches, requête-réponse |
| Kafka | journal partitionné | rétention, relecture | par partition | flux d'événements |
| ActiveMQ | files et sujets JMS | jusqu'à l'acquittement | par file | Java d'entreprise |
| JMS de serveur d'application | files et sujets | jusqu'à l'acquittement | par file | Jakarta EE existant |
| Amazon SQS | files en ligne | jusqu'à 14 jours | FIFO par groupe | découplage sur AWS |
| Amazon SNS | sujets en ligne | non durable | FIFO possible | diffusion |
---
# Choisir
1. Un destinataire ou tous les abonnés ?
2. Faut-il **relire** l'historique ?
3. Le **routage** est-il complexe ?
4. Quel **volume** soutenu ?
5. Requête-réponse, priorités, relances temporisées ?
6. Quelle infrastructure existe déjà ?
7. Quelles garanties d'**ordre** et de **livraison** ?
---
# Partie 8 - Point à point et RabbitMQ
<!-- section -->
Files, échanges, acquittement, prefetch, relance, DLQ, requête-réponse, priorité, ordre
---
# Le modèle file
```flux Chaque message est remis à un seul consommateur
Producteur -> File -> Consommateur 1 ; File -> Consommateur 2 ; File -> Consommateur 3
```
- Consommateurs **concurrents** : partage du travail
- FIFO ; le message reste tant qu'il n'est pas **acquitté**
---
# Architecture AMQP 0-9-1
```flux Le producteur publie vers un échange
Producteur -> Echange : clé de routage ; Echange -> File A : liaison ; Echange -> File B : liaison ; File A -> Consommateur A ; File B -> Consommateur B
```
| Echange | Routage |
|---|---|
| direct | clé exacte |
| fanout | toutes les files liées |
| topic | motifs `*` et `#` |
| headers | en-têtes |
---
# Files dans RabbitMQ 4
- **Classique** : un noeud ; réplication supprimée en 4.0
- **Quorum** : répliquée (Raft), recommandée en production
- **Stream** : journal relisable
- `durable`, `exclusive`, `autoDelete`, arguments `x-...`

> RabbitMQ 4 refuse par défaut une file **non durable et non exclusive** (erreur 541)
---
# Acquittement
```seq Le message reste dans la file tant qu'il n'est pas acquitté
participants: Producteur, File, Consommateur
Producteur ->> File: M1, M2
File ->> Consommateur: M1
Consommateur --> File: ack M1
File ->> Consommateur: M2
Consommateur --> File: nack M2 (remis en file)
```
- Automatique : perte possible ; manuel après traitement : relivraison (`redelivered`)
- Côté producteur : **confirmations de publication**
---
# Prefetch et répartition
- `prefetch(n)` : au plus n messages **non acquittés** par consommateur
- Sans limite : tourniquet aveugle, un lent accumule, un rapide attend
- `prefetch(1)` : répartition selon la capacité réelle
- C'est aussi une **back-pressure**
---
# Relance temporisée et DLQ
- Remettre en file immédiatement : relance inutile, **message empoisonné** en boucle
- **TTL** (`x-message-ttl`) + **dead-letter exchange** (`x-dead-letter-exchange`)
- Un message « meurt » : refusé sans remise, expiré, file pleine, limite de livraisons
- En-tête `x-death` : file, motif, nombre de passages
- Après N tentatives : **dead-letter queue**, avec le motif de l'échec
- Files quorum : limite de 20 livraisons par défaut depuis 4.0 ; règles de comptage modifiées en 4.3
---
# Requête-réponse
```seq replyTo et correlationId
participants: Client, File requêtes, Serveur, File réponses
Client ->> File requêtes: requête (replyTo, correlationId=42)
File requêtes ->> Serveur: requête
Serveur ->> File réponses: réponse (correlationId=42)
File réponses ->> Client: réponse
```
- Plusieurs requêtes en cours, associées par `correlationId` ; délai maximal côté client
- **Direct reply-to** : `amq.rabbitmq.reply-to`, acquittement automatique, même canal, un seul consommateur par canal
---
# Priorité et ordre
- `x-max-priority` (1 à 255, petite valeur recommandée) sur une file classique
- Effet seulement si des messages **attendent**
- Ordre de **remise**, pas de **traitement** : perdu avec plusieurs consommateurs, relances, priorités
- Garder l'ordre par objet : consommateur unique actif, ou **partitionner** par clé
---
# TP6 - RabbitMQ point à point
<!-- section -->
10h00-12h00 : structure, acquittement, répartition, priorité, relance, DLQ, requête-réponse
---
# Partie 9 - Publish/subscribe et Kafka
<!-- section -->
Sujets, partitions, clés, groupes, offsets
---
# Publish/subscribe
```flux Chaque abonné reçoit sa copie
Producteur -> Sujet -> Facturation ; Sujet -> Statistiques ; Sujet -> Fidélité
```
| | File | Sujet |
|---|---|---|
| Destinataires | un seul | tous les abonnés |
| Message | commande | événement |
| Ajouter un destinataire | partage la charge | nouveau traitement |
---
# Kafka : un journal distribué
| Notion | Définition |
|---|---|
| sujet | flux nommé |
| partition | journal ordonné, en ajout seul |
| offset | position dans la partition |
| rétention | durée, taille ou compactage |
| réplication | leader, suiveurs, ISR |
| KRaft | gestion des métadonnées sans ZooKeeper, seul mode depuis Kafka 4.0 (mars 2025) |
---
# La clé fixe la partition
```flux Même clé, même partition, donc ordre conservé
Producteur -> Partition 0 : clé C1, C4 ; Producteur -> Partition 1 : clé C2 ; Producteur -> Partition 2 : clé C3
```
- **Ordre garanti seulement dans une partition**
- `acks` : 0, 1, `all` ; **producteur idempotent**
---
# Groupes de consommateurs
```flux Dans un groupe : partage ; entre groupes : diffusion
P0 -> Facturation 1 ; P1 -> Facturation 1 ; P2 -> Facturation 2 ; P0 -> Statistiques ; P1 -> Statistiques ; P2 -> Statistiques
```
- Parallélisme maximal = nombre de partitions
- Arrivée ou départ : **rééquilibrage**
- Offset **commité** par groupe ; **lag** = retard
---
# KafkaJS
```typescript
const c = kafka.consumer({ groupId: 'relances' });
await c.subscribe({ topic: 'emprunts', fromBeginning: true });
await c.run({ autoCommit: false, eachMessage: async ({ partition, message }) => {
  /* traiter */
  await c.commitOffsets([{ topic: 'emprunts', partition, offset: (BigInt(message.offset) + 1n).toString() }]);
}});
```
- Dernière version 2.2.4 (février 2023) : non maintenu ; alternative `@confluentinc/kafka-javascript`
- Exception dans `eachMessage` : message rejoué **localement** ; seul l'offset commité compte après une panne
---
# RabbitMQ et Kafka
| | RabbitMQ | Kafka |
|---|---|---|
| Stockage | supprimé après acquittement | conservé selon la rétention |
| Progression suivie par | le broker | le consommateur (offset) |
| Relecture | non (sauf streams) | oui |
| Routage | riche | sujet et clé |
| Parallélisme | consommateurs | partitions |
| Relance, DLQ, priorité | fournis | à construire |
---
# TP7 - Kafka publish/subscribe
<!-- section -->
13h45-15h15 : clés et partitions, groupes, vraies pannes de consommateur
---
# Partie 10 - Garanties de livraison
<!-- section -->
Au plus une fois, au moins une fois, exactement une fois
---
# Trois garanties
| Garantie | Risque accepté |
|---|---|
| au plus une fois | perte |
| au moins une fois | doublon |
| exactement une fois | aucun, coût et périmètre limités |

```flux Trois étapes, trois risques
Producteur -> Broker : envoi ; Broker -> Stockage : conservation ; Broker -> Consommateur : remise et traitement
```
---
# Confirmer avant ou après ?
<!-- deux -->
**Avant le traitement**

- panne pendant le traitement
- message non relivré
- **au plus une fois**

|||

**Après le traitement**

- panne avant la confirmation
- message relivré, effet appliqué deux fois
- **au moins une fois**

Aucun ordre n'évite les deux : la panne peut survenir **entre** les deux opérations.
---
# Exactement une fois, en pratique
- **Traitement idempotent** : identifiant mémorisé avec l'effet, dans la même transaction
- **Producteur idempotent** : Kafka ; déduplication des files FIFO SQS sur 5 minutes
- **Transactions Kafka** : lire, calculer, écrire, commiter ensemble ; seulement **dans** Kafka
- **Boîte d'envoi transactionnelle** : le message écrit en base avec l'effet, publié ensuite

> Exactement une fois = au moins une fois + traitement idempotent
---
# Garanties selon les modèles
| Modèle | Par défaut | Pour faire mieux |
|---|---|---|
| REST, gRPC | aucune, issue inconnue | relance idempotente, clé d'idempotence |
| WebSocket | au plus une fois | accusés et numéros de séquence |
| SSE | reprise si `Last-Event-ID` géré | rejouer depuis l'identifiant |
| Webhook | au moins une fois | dédoublonner par identifiant |
| RabbitMQ | au moins une fois (ack manuel, persistance, confirmations) | idempotence |
| Kafka | selon l'ordre commit-traitement | idempotence, transactions |
---
# Partie 11 - Synthèse
<!-- section -->
Choisir un modèle de communication
---
# Tableau de décision
| Besoin | Technologie |
|---|---|
| ressource, API publique ou mobile | REST |
| réponse volumineuse progressive | REST réactif, flux serveur gRPC |
| appels internes rapides, contrat strict | gRPC |
| pousser vers un navigateur | SSE |
| dialogue temps réel avec un navigateur | WebSocket |
| être prévenu par un partenaire | webhook |
| tâches, relances, priorité | RabbitMQ |
| événements, plusieurs lecteurs, historique | Kafka |
---
# Un système réel combine les modèles
```flux Une commande traverse plusieurs modèles
Client -> API REST : POST commande ; API REST -> Kafka : commande payée ; Kafka -> Préparation : groupe ; Préparation -> RabbitMQ : tâche ; Kafka -> Tableau de bord : SSE
```
---
# Bilan des trois jours
- Partir du besoin : faut-il attendre ? combien de destinataires ? quel volume ? quel risque de perte ou de doublon ?
- Synchrone : simple, mais couplé ; asynchrone : découplé, mais à exploiter
- Les garanties se construisent de bout en bout : producteur, broker, consommateur
- Pensez au fichier `USAGE-IA.md` de chaque TP

Merci.
