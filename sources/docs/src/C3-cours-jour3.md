---
titre: Cours - Jour 3
sous_titre: Systèmes de messages, point à point avec RabbitMQ, publish/subscribe avec Kafka, garanties de livraison
entete: Cours jour 3 - Messages, RabbitMQ, Kafka, garanties
public: apprenant
meta: Mastère 1 - 12 apprenants - Jour 3 sur 3 - 8h30-12h00 et 13h00-16h30
---

# Partie 7 - Les systèmes orientés messages

## 7.1 Principe

Un **système orienté messages** (MOM, Message-Oriented Middleware) est un logiciel intermédiaire, le **broker**, qui reçoit des messages de **producteurs** (ou émetteurs), les **conserve**, et les remet à des **consommateurs** (ou destinataires). Le producteur et le consommateur ne communiquent jamais directement : chacun ne connaît que le broker et le nom d'une **destination** (une file ou un sujet).

```flux Le broker découple producteurs et consommateurs
Producteur 1 -> Broker ; Producteur 2 -> Broker ; Broker -> Consommateur A ; Broker -> Consommateur B
```

Ce découplage apporte :

- **découplage temporel** : le consommateur peut être arrêté au moment de l'envoi ; il traitera le message à son retour ;
- **découplage de localisation** : ajouter, déplacer ou remplacer un consommateur ne change rien pour le producteur ;
- **lissage de charge** (load leveling) : un pic de 10 000 commandes en une minute s'accumule dans la file et se traite au rythme des consommateurs, sans les saturer ;
- **passage à l'échelle horizontal** : ajouter des consommateurs sur une même file répartit le travail ;
- **fiabilité** : le message persiste dans le broker jusqu'à ce qu'un consommateur confirme l'avoir traité.

En contrepartie : une **infrastructure** de plus à installer, surveiller et sécuriser ; une **cohérence à terme** (l'effet n'est pas immédiat) ; des messages **dupliqués** ou **désordonnés** à prévoir ; un débogage plus difficile, car la cause et l'effet sont séparés dans le temps.

## 7.2 Structure d'un message

Quel que soit le système, un message se compose de deux parties :

- les **métadonnées** : des **propriétés** standard, reconnues par le broker ou par les bibliothèques, et des **en-têtes** applicatifs libres ;
- le **corps** (payload) : les données métier, sous forme d'octets. Le broker ne l'interprète pas ; le format (JSON, Avro, Protobuf) est un contrat entre producteurs et consommateurs.

| Propriété | Rôle |
|---|---|
| identifiant du message (`message-id`) | unique ; sert à détecter les doublons |
| identifiant de corrélation (`correlation-id`) | relie une réponse à sa requête, ou les messages d'un même traitement |
| adresse de réponse (`reply-to`) | destination où envoyer la réponse (motif requête-réponse) |
| horodatage (`timestamp`) | date de production |
| type (`type`) | nature de l'événement ou de la commande (`commande.payee`) |
| type de contenu (`content-type`) | format du corps (`application/json`) |
| persistance (`delivery-mode`) | écrire ou non le message sur disque |
| priorité (`priority`) | ordre de remise relatif |
| expiration (`expiration`, TTL) | durée de vie au-delà de laquelle le message est retiré |
| clé (Kafka) | détermine la partition, donc l'ordre relatif des messages |

**Commande ou événement.** Un message de **commande** demande une action à un destinataire précis (« préparer la commande C1 ») ; un message d'**événement** annonce un fait accompli, sans savoir qui s'y intéresse (« la commande C1 a été payée »). Les commandes vont naturellement dans des files, les événements dans des sujets.

La spécification **CloudEvents** (Cloud Native Computing Foundation) normalise une enveloppe commune pour les événements, indépendante du broker :

```json
{
  "specversion": "1.0",
  "id": "a3f1c2e8-5b1d-4c19-9d0e-2f6b8a7c4d11",
  "source": "/bibliotheque/emprunts",
  "type": "fr.biblio.emprunt.rendu",
  "time": "2026-12-04T09:30:00Z",
  "datacontenttype": "application/json",
  "data": { "emprunt": "E1093", "lecteur": "L042" }
}
```

## 7.3 Protocoles

| Protocole ou API | Nature | Utilisé par |
|---|---|---|
| **AMQP 0-9-1** | protocole binaire ; modèle échange, liaison, file | RabbitMQ (protocole historique) |
| **AMQP 1.0** | protocole binaire normalisé OASIS et ISO/IEC 19464, différent de 0-9-1 | ActiveMQ Artemis, Azure Service Bus, RabbitMQ 4 (support natif) |
| **MQTT** | protocole léger de publish/subscribe (OASIS), niveaux de qualité de service 0, 1 et 2 | objets connectés ; RabbitMQ par extension, Mosquitto, HiveMQ |
| **STOMP** | protocole texte simple | RabbitMQ et ActiveMQ par extension |
| **JMS / Jakarta Messaging** | **API Java**, pas un protocole : chaque fournisseur a son propre transport | serveurs d'application Java, ActiveMQ |
| **Protocole Kafka** | protocole binaire propre à Kafka, sur TCP | Kafka et systèmes compatibles |
| **HTTP** | API REST des services en ligne | Amazon SQS et SNS, Google Pub/Sub |

## 7.4 Les principaux systèmes

| Système | Modèle principal | Conservation | Ordre | Points forts | Cas d'usage |
|---|---|---|---|---|---|
| **RabbitMQ** | files (point à point), pub/sub par échanges | jusqu'à l'acquittement (ou rétention dans les streams) | par file | routage riche, motifs point à point complets, protocoles multiples | tâches à distribuer, requête-réponse, intégration |
| **Apache Kafka** | journal partitionné (pub/sub) | rétention configurable (durée, taille), relecture possible | par partition | débit élevé, rétention, relecture, groupes de consommateurs | flux d'événements, analytique, intégration de données |
| **Apache ActiveMQ** (Classic, Artemis) | files et sujets JMS | jusqu'à l'acquittement | par file | conformité JMS, protocoles multiples | applications Java d'entreprise |
| **Service JMS d'un serveur d'application** (WildFly, WebLogic, WebSphere, Payara) | files et sujets JMS | jusqu'à l'acquittement | par file | intégré aux transactions du serveur | applications Jakarta EE existantes |
| **Amazon SQS** | files en ligne (standard ou FIFO) | jusqu'à 14 jours | FIFO : par groupe de messages | aucune infrastructure à gérer, élasticité | découplage de services sur AWS |
| **Amazon SNS** | sujets en ligne, diffusion vers files, fonctions, HTTP, e-mail | pas de conservation durable | FIFO possible | diffusion à de nombreux abonnés | notification, diffusion SNS vers plusieurs SQS |

Les ordres de grandeur de débit publiés varient beaucoup selon le matériel, la taille des messages et la configuration ; ce tableau reste volontairement qualitatif. Pour comparer sur votre propre cas, mesurez.

Caractéristiques architecturales :

| Caractéristique | RabbitMQ | Kafka | Services en ligne (SQS, SNS) |
|---|---|---|---|
| Fiabilité | messages persistants, confirmations de publication, files répliquées (quorum) | réplication des partitions, `acks=all` | gérée par le fournisseur, réplication multizone |
| Disponibilité | grappe de noeuds, files quorum (Raft) | grappe, réplicas synchronisés, contrôleurs KRaft | gérée, engagement de service du fournisseur |
| Réactivité et performance | latence faible ; débit élevé, inférieur à Kafka sur les gros volumes | débit très élevé grâce aux écritures séquentielles et aux lots ; latence faible à moyenne | latence plus élevée (HTTP), débit élastique |
| Exploitation | moyenne | plus lourde (partitions, rééquilibrages, rétention) | minimale, coût à l'usage |

## 7.5 Choisir le système adapté

Questions à se poser, dans cet ordre :

1. **Chaque message doit-il être traité par un seul destinataire, ou par tous les abonnés ?** Un seul : file. Tous : publish/subscribe.
2. **Faut-il relire l'historique** (rejouer les événements, ajouter un nouveau consommateur qui part du début) ? Oui : Kafka (ou les streams RabbitMQ).
3. **Le routage est-il complexe** (selon le type, la région, des motifs de clé) ? Oui : RabbitMQ et ses échanges.
4. **Quel volume** ? Des centaines de milliers de messages par seconde de façon soutenue orientent vers Kafka.
5. **Faut-il un motif requête-réponse, des priorités, des relances temporisées ?** RabbitMQ les fournit directement.
6. **Quelle infrastructure est déjà en place ?** Sur AWS sans équipe d'exploitation : SQS et SNS. Dans un existant Jakarta EE : JMS.
7. **Quelles garanties d'ordre et de livraison** le métier exige-t-il (partie 10) ?

# Partie 8 - Le modèle point à point et RabbitMQ {: .saut}

## 8.1 Le modèle file (queue)

Dans le modèle **point à point**, le producteur dépose un message dans une **file** (queue) ; **un seul** consommateur le reçoit, même si plusieurs sont abonnés à la file. Plusieurs consommateurs d'une même file sont des **consommateurs concurrents** (competing consumers) : ils se partagent le travail.

```flux Point à point : chaque message est remis à un seul des consommateurs
Producteur -> File -> Consommateur 1 ; File -> Consommateur 2 ; File -> Consommateur 3
```

```seq Cycle de vie d'un message dans une file
participants: Producteur, File, Consommateur
Producteur ->> File: publier M1
Producteur ->> File: publier M2
File ->> Consommateur: remettre M1
note Consommateur: traitement
Consommateur --> File: ack M1 (M1 supprimé)
File ->> Consommateur: remettre M2
Consommateur --> File: nack M2 (remis en file)
```

Une file est par défaut **FIFO** (premier entré, premier sorti). Un message reste dans la file tant qu'il n'est pas **acquitté**.

## 8.2 Architecture de RabbitMQ (AMQP 0-9-1)

| Elément | Rôle |
|---|---|
| **Connexion** | connexion TCP entre une application et le broker, coûteuse à ouvrir : une par application, durable |
| **Canal** (channel) | connexion logique légère multiplexée sur une connexion ; on publie et consomme toujours via un canal |
| **Echange** (exchange) | reçoit les messages des producteurs et les **route** vers des files ; il ne stocke rien |
| **Liaison** (binding) | règle qui relie un échange à une file, avec un motif de routage |
| **Clé de routage** (routing key) | étiquette fournie par le producteur, comparée aux liaisons |
| **File** (queue) | stocke les messages jusqu'à leur consommation |
| **Hôte virtuel** (vhost) | espace isolé de files, d'échanges et de droits |

```flux Modèle AMQP 0-9-1 : le producteur publie vers un échange, jamais directement vers une file
Producteur -> Echange : clé de routage ; Echange -> File A : liaison ; Echange -> File B : liaison ; File A -> Consommateur A ; File B -> Consommateur B
```

Les **types d'échange** :

| Type | Routage | Usage |
|---|---|---|
| direct | clé de routage égale à la clé de liaison | distribuer par catégorie exacte |
| fanout | vers toutes les files liées, clé ignorée | diffusion (publish/subscribe) |
| topic | motif avec jokers : `*` remplace un mot, `#` zéro ou plusieurs mots (`commande.*.fr`) | routage hiérarchique |
| headers | selon les en-têtes du message | routage multicritère |

L'**échange par défaut** (nom vide `""`) est un échange direct auquel chaque file est liée automatiquement par son propre nom : publier vers `""` avec la clé `taches` dépose le message dans la file `taches`. C'est ce que fait la méthode `sendToQueue` de la bibliothèque amqplib.

**Propriétés d'une file** : `durable` (la définition survit au redémarrage du broker), `exclusive` (réservée à la connexion qui l'a créée, supprimée à sa fermeture), `autoDelete` (supprimée quand son dernier consommateur part), et des **arguments** optionnels (`x-message-ttl`, `x-dead-letter-exchange`, `x-max-priority`...). Une file durable ne rend pas ses messages durables : il faut aussi publier chaque message comme **persistant**.

**Types de files** dans RabbitMQ 4 :

- **classique** (classic) : file sur un seul noeud, type par défaut. La réplication des files classiques (« mirroring ») a été supprimée en version 4.0 ;
- **quorum** : file répliquée sur plusieurs noeuds par l'algorithme de consensus Raft, recommandée en production pour la tenue aux pannes ;
- **stream** : journal en ajout seul, relisable, proche du modèle Kafka.

::: attention
**RabbitMQ 4 et files temporaires.** Les versions 4.x refusent par défaut la déclaration d'une file **non durable et non exclusive** (fonctionnalité dépréciée `transient_nonexcl_queues`) : la connexion est fermée avec une erreur 541. Déclarez vos files durables, ou exclusives si elles sont propres à une connexion.
:::

La console d'administration (extension `management`) est accessible sur le port 15672 : files, messages en attente, débits, consommateurs, et possibilité de publier ou de lire un message à la main.

## 8.3 Les motifs du point à point

### Acquittement

Un consommateur **acquitte** (`ack`) un message pour signifier au broker qu'il peut le supprimer. Deux modes :

- **acquittement automatique** (`noAck: true`) : le message est considéré comme traité dès son envoi au consommateur. Si celui-ci plante pendant le traitement, le message est **perdu** ;
- **acquittement manuel** : le consommateur acquitte **après** le traitement. Si la connexion ou le canal se ferment avant, le broker **remet** le message à un autre consommateur, marqué `redelivered`.

Un consommateur peut aussi **refuser** un message : `nack(msg, plusieurs, remettreEnFile)` ou `reject(msg, remettreEnFile)`. Avec `remettreEnFile = true`, le message retourne dans la file ; avec `false`, il est supprimé, ou envoyé vers un échange de lettres mortes si la file en a un.

Côté producteur, les **confirmations de publication** (publisher confirms) permettent de savoir que le broker a bien pris en charge un message ; sans elles, un message publié juste avant une panne du broker peut être perdu sans que le producteur le sache.

### Préchargement et répartition équitable

Le **prefetch** (préchargement, `channel.prefetch(n)`) limite le nombre de messages **non acquittés** qu'un consommateur peut détenir. Sans limite, le broker envoie les messages en tourniquet dès leur arrivée : un consommateur lent accumule une longue liste de messages en attente pendant qu'un autre, rapide, reste inactif. Avec `prefetch(1)`, un consommateur ne reçoit un nouveau message qu'après avoir acquitté le précédent : la charge se répartit selon la capacité réelle de chacun. C'est aussi une forme de **back-pressure** : le broker cesse d'envoyer quand le consommateur est occupé.

### Relance (retry)

Un traitement peut échouer pour une raison **transitoire** (service tiers indisponible) ou **permanente** (données invalides). Remettre immédiatement le message en file (`nack` avec remise) a deux défauts : la relance est instantanée, donc souvent inutile, et un message qui échoue toujours tourne en boucle (message **empoisonné**, poison message).

Une relance **temporisée** s'obtient avec deux mécanismes de RabbitMQ :

- la **durée de vie** (TTL, time-to-live) : un argument `x-message-ttl` sur une file fait expirer ses messages après un délai ;
- l'**échange de lettres mortes** (DLX, dead-letter exchange) : un argument `x-dead-letter-exchange` (et éventuellement `x-dead-letter-routing-key`) indique où envoyer les messages « morts » d'une file.

Un message devient « mort » lorsqu'il est refusé sans remise en file, qu'il expire (TTL), que la file dépasse sa longueur maximale, ou (files quorum) qu'il dépasse la limite de livraisons. En combinant une file de travail et une file d'attente sans consommateur, dont les messages expirent vers la file de travail, on obtient une relance après un délai. RabbitMQ ajoute à chaque passage un en-tête `x-death` qui décrit les « morts » successives du message (file, motif, nombre), ce qui permet de compter les tentatives.

### Dead-letter queue

Après un nombre maximal de tentatives, le message est placé dans une **dead-letter queue** (DLQ, file des lettres mortes), où il ne bloque plus le traitement des autres. Un opérateur ou un outil l'examine, le corrige, le rejoue ou le supprime. Ajouter au message la raison de l'échec (un en-tête) facilite ce diagnostic. C'est le motif **Dead Letter Channel** des Enterprise Integration Patterns.

Les files **quorum** de RabbitMQ 4 appliquent par défaut une **limite de 20 livraisons** au-delà de laquelle un message est supprimé ou envoyé vers la DLX. Depuis la version 4.3, seules les livraisons réellement échouées sont comptées (un `nack` avec remise en file ne compte plus, un `reject` compte) : lisez la documentation de la version que vous utilisez.

### Requête-réponse (request-reply)

Une file permet aussi un échange de type requête-réponse, asynchrone :

```seq Requête-réponse sur files : replyTo et correlationId
participants: Client, File requêtes, Serveur, File réponses
Client ->> File requêtes: requête (replyTo, correlationId=42)
File requêtes ->> Serveur: requête
Serveur ->> File réponses: réponse (correlationId=42)
File réponses ->> Client: réponse
note Client: associe la réponse à la requête 42
```

- le client indique dans `replyTo` la file où il attend la réponse, et un `correlationId` unique ;
- le serveur publie sa réponse dans cette file en recopiant le `correlationId` ;
- le client associe chaque réponse reçue à sa requête grâce au `correlationId`, ce qui permet d'avoir plusieurs requêtes en cours ;
- le client fixe un **délai maximal** : sans réponse, il abandonne (et le message de requête peut porter une `expiration`).

La file de réponse peut être une file **exclusive** créée par le client, ou la pseudo-file **direct reply-to** de RabbitMQ (`amq.rabbitmq.reply-to`), qui évite de créer une file : le client doit alors consommer cette pseudo-file en mode acquittement automatique, **avant** de publier, et sur le **même canal** que celui de la publication. Un canal ne peut porter qu'un seul consommateur de direct reply-to.

### Priorisation

Une file classique déclarée avec l'argument `x-max-priority` (entier de 1 à 255 ; la documentation recommande une petite valeur, de 2 à 4 environ, car chaque niveau coûte de la mémoire et du calcul) remet en premier les messages dont la propriété `priority` est la plus élevée ; à priorité égale, l'ordre FIFO est conservé. La priorité n'a d'effet que lorsque des messages **attendent** dans la file : si les consommateurs sont plus rapides que les producteurs, chaque message est remis dès son arrivée. Les files quorum gèrent des priorités selon des règles différentes, qui ont changé avec la version 4.3.

### Ordonnancement

Une file garantit l'ordre de **remise**, pas l'ordre de **traitement**. L'ordre est perdu dès que :

- plusieurs consommateurs traitent en parallèle (le message 2 peut finir avant le message 1) ;
- un message est remis en file ou relancé (il repasse derrière les autres) ;
- des priorités sont utilisées.

Si l'ordre importe pour un même objet métier (les événements d'une même commande), on peut n'avoir qu'**un** consommateur actif par file (option `x-single-active-consumer`), ou **partitionner** : une file par groupe de clés, chaque groupe étant traité par un seul consommateur. C'est exactement le principe des partitions de Kafka (partie 9).

## 8.4 La bibliothèque amqplib

```typescript
import amqp from 'amqplib';

const connexion = await amqp.connect('amqp://utilisateur:motdepasse@localhost:5672');
const canal = await connexion.createChannel();

await canal.assertQueue('notifications', { durable: true });   // déclaration idempotente

// Publication via l'échange par défaut : la clé de routage est le nom de la file
canal.sendToQueue('notifications', Buffer.from(JSON.stringify({ lecteur: 'L042' })), {
  persistent: true, contentType: 'application/json', messageId: 'n-001',
});

// Consommation avec acquittement manuel
await canal.prefetch(1);
await canal.consume('notifications', (msg) => {
  if (!msg) return;                               // null : consommateur annulé par le broker
  const corps = JSON.parse(msg.content.toString());
  console.log(corps, msg.properties.messageId, msg.fields.redelivered);
  canal.ack(msg);
}, { noAck: false });

const un = await canal.get('notifications', { noAck: true });   // lecture ponctuelle d'un message (ou false)
```

| Méthode | Rôle |
|---|---|
| `assertQueue(nom, options)` | crée la file si elle n'existe pas ; erreur 406 si elle existe avec des arguments différents |
| `deleteQueue(nom)` | supprime une file |
| `sendToQueue(file, contenu, propriétés)` | publie vers l'échange par défaut |
| `publish(echange, cle, contenu, propriétés)` | publie vers un échange nommé |
| `consume(file, fonction, options)` | démarre un consommateur, renvoie `{ consumerTag }` |
| `cancel(consumerTag)` | arrête un consommateur |
| `ack(msg)`, `nack(msg, plusieurs, remettre)`, `reject(msg, remettre)` | acquittement et refus |
| `prefetch(n)` | nombre maximal de messages non acquittés par consommateur |

Les propriétés d'un message reçu sont dans `msg.properties` (`headers`, `correlationId`, `replyTo`, `messageId`, `priority`...), les informations de remise dans `msg.fields` (`redelivered`, `routingKey`...).

::: attention
**Erreur 406 PRECONDITION_FAILED.** Redéclarer une file existante avec d'autres arguments (par exemple ajouter `x-max-priority`) ferme le canal. Supprimez la file (console d'administration ou `deleteQueue`) avant de la redéclarer.
:::

# Partie 9 - Le modèle publish/subscribe et Kafka {: .saut}

## 9.1 Le modèle publish/subscribe

Dans le modèle **publish/subscribe** (publication-abonnement), le producteur publie dans un **sujet** (topic) ; **chaque abonné** reçoit **sa propre copie** de chaque message. Le producteur ne connaît pas les abonnés, dont le nombre peut varier.

```flux Publish/subscribe : chaque abonné reçoit tous les messages
Producteur -> Sujet -> Facturation ; Sujet -> Statistiques ; Sujet -> Fidélité
```

| Critère | File (point à point) | Sujet (publish/subscribe) |
|---|---|---|
| Destinataires d'un message | un seul consommateur | tous les abonnés |
| Message typique | commande (« fais ceci ») | événement (« ceci s'est produit ») |
| Ajouter un destinataire | partage la charge existante | ajoute un nouveau traitement indépendant |
| Couplage | le producteur sait qu'un traitement existe | le producteur ignore tout des abonnés |

Avec RabbitMQ, on réalise du publish/subscribe en publiant vers un échange **fanout** ou **topic**, chaque abonné ayant **sa** file liée à cet échange. Avec Kafka, c'est le fonctionnement natif.

## 9.2 Architecture de Kafka

Kafka n'est pas une file de messages au sens classique : c'est un **journal** (log) distribué, en **ajout seul** (append-only), dont les messages sont conservés pendant une durée configurée, qu'ils aient été lus ou non.

| Notion | Définition |
|---|---|
| **Broker** | serveur Kafka ; une **grappe** (cluster) en compte plusieurs |
| **Contrôleur** | noeud qui gère les métadonnées de la grappe (sujets, partitions, leaders). Depuis Kafka 4.0 (mars 2025), cette gestion est assurée par Kafka lui-même selon le protocole **KRaft** (fondé sur Raft) ; ZooKeeper n'est plus utilisé |
| **Sujet** (topic) | flux nommé d'enregistrements |
| **Partition** | un sujet est découpé en partitions ; chacune est un journal ordonné, stocké sur un broker |
| **Offset** | position d'un enregistrement dans sa partition (0, 1, 2...) |
| **Rétention** | durée ou taille au-delà de laquelle les anciens enregistrements sont supprimés ; ou **compactage** : on ne garde que le dernier enregistrement de chaque clé |
| **Réplication** | chaque partition a un **leader** et des **suiveurs** sur d'autres brokers ; les réplicas à jour forment l'ISR (in-sync replicas) |
| **Enregistrement** (record) | clé (facultative), valeur, en-têtes, horodatage |

```flux Un sujet de 3 partitions : la clé détermine la partition
Producteur -> Partition 0 : clé C1, C4 ; Producteur -> Partition 1 : clé C2 ; Producteur -> Partition 2 : clé C3
```

### Le producteur et la clé

Le producteur choisit la partition de chaque enregistrement. Si l'enregistrement a une **clé**, la partition est calculée par une fonction de hachage de la clé : **tous les enregistrements d'une même clé vont dans la même partition**, donc sont lus dans l'ordre où ils ont été écrits. Sans clé, les enregistrements sont répartis entre les partitions et aucun ordre relatif n'est garanti.

::: encadre
**L'ordre dans Kafka n'est garanti qu'à l'intérieur d'une partition.** Choisir la clé revient à choisir ce qui doit rester ordonné : les événements d'une même commande, d'un même compte, d'un même capteur.
:::

Le paramètre `acks` du producteur règle le niveau de confirmation : `0` (aucune), `1` (le leader a écrit), `all` ou `-1` (tous les réplicas synchronisés ont écrit). Le **producteur idempotent** numérote ses envois pour que le broker élimine les doublons causés par ses propres relances réseau.

### Le consommateur, les groupes et les offsets

Un consommateur lit une partition **en avançant son offset**. Il ne supprime rien : un autre lecteur peut lire les mêmes enregistrements, et un lecteur peut revenir en arrière (relecture).

Un **groupe de consommateurs** (consumer group) est un ensemble de consommateurs qui portent le même identifiant de groupe et se **partagent les partitions** d'un sujet : chaque partition est attribuée à **un seul** membre du groupe.

- **Au sein d'un groupe**, on obtient un comportement de **file** : chaque enregistrement est traité par un seul membre, et la charge est répartie.
- **Entre groupes**, on obtient du **publish/subscribe** : chaque groupe reçoit tous les enregistrements, indépendamment des autres.

```flux Deux groupes sur un sujet de 3 partitions
P0 -> Facturation instance 1 ; P1 -> Facturation instance 1 ; P2 -> Facturation instance 2 ; P0 -> Statistiques ; P1 -> Statistiques ; P2 -> Statistiques
```

Conséquences :

- le **parallélisme maximal** d'un groupe est égal au nombre de partitions : avec 3 partitions, un 4e membre reste inactif ;
- quand un membre arrive ou part, le groupe **se rééquilibre** (rebalance) : les partitions sont réattribuées, ce qui suspend brièvement la consommation ;
- chaque groupe enregistre dans Kafka (sujet interne `__consumer_offsets`) l'offset **commité** de chaque partition : c'est l'endroit où il reprendra après un redémarrage ;
- le **retard** (lag) est l'écart entre le dernier offset écrit et l'offset commité : c'est l'indicateur principal de santé d'un consommateur.

Le **commit** de l'offset peut être automatique (périodique) ou manuel. Le moment où l'on commite par rapport au traitement détermine la garantie de livraison (partie 10).

## 9.3 La bibliothèque KafkaJS

```typescript
import { Kafka } from 'kafkajs';

const kafka = new Kafka({ clientId: 'biblio', brokers: ['localhost:9092'] });

const admin = kafka.admin(); await admin.connect();
await admin.createTopics({ topics: [{ topic: 'emprunts', numPartitions: 3, replicationFactor: 1 }] });
await admin.disconnect();

const producteur = kafka.producer();
await producteur.connect();
await producteur.send({
  topic: 'emprunts',
  messages: [{ key: 'L042', value: JSON.stringify({ type: 'EMPRUNT_RENDU', emprunt: 'E1093' }) }],
});

const consommateur = kafka.consumer({ groupId: 'relances' });
await consommateur.connect();
await consommateur.subscribe({ topic: 'emprunts', fromBeginning: true });
await consommateur.run({
  eachMessage: async ({ topic, partition, message }) => {
    console.log(partition, message.offset, message.key?.toString(), message.value?.toString());
  },
});
```

| Elément | Rôle |
|---|---|
| `kafka.producer({ idempotent, maxInFlightRequests })` | producteur ; idempotent avec au plus une requête en vol pour préserver l'ordre |
| `producer.send({ topic, acks, messages })` | envoi d'un lot ; chaque message : `key`, `value`, `headers` |
| `kafka.consumer({ groupId })` | consommateur membre d'un groupe |
| `consumer.subscribe({ topic, fromBeginning })` | `fromBeginning` ne joue que pour un groupe sans offset commité |
| `consumer.run({ autoCommit, eachMessage })` | boucle de consommation ; `autoCommit: false` pour commiter soi-même |
| `consumer.commitOffsets([{ topic, partition, offset }])` | commit : on commite l'offset du **prochain** message à lire (offset lu + 1) |

::: attention
**Etat de KafkaJS.** KafkaJS est écrit entièrement en JavaScript et facile à installer, mais sa dernière version (2.2.4) date de février 2023 et le projet n'est plus activement maintenu. Il fonctionne avec Kafka 4.1 pour les usages de ce cours (vérifié pour la préparation). En production, évaluez la bibliothèque `@confluentinc/kafka-javascript`, maintenue, qui propose une API proche. Sous Node.js 24, KafkaJS peut afficher un avertissement `TimeoutNegativeWarning` : il n'a eu aucune conséquence observée dans les TP.

**Particularité utile à connaître** : si votre fonction `eachMessage` lève une exception, KafkaJS relit le message localement et le repasse à votre fonction, indépendamment de l'offset commité. Ce qui compte pour une **reprise après panne**, c'est l'offset commité dans Kafka au moment où le processus s'arrête.
:::

## 9.4 RabbitMQ et Kafka : synthèse

| Critère | RabbitMQ | Kafka |
|---|---|---|
| Modèle de stockage | file : message supprimé après acquittement | journal : enregistrement conservé selon la rétention |
| Qui suit la progression | le broker (messages acquittés ou non) | le consommateur (offset commité) |
| Relecture | non (sauf streams) | oui, depuis n'importe quel offset |
| Routage | riche (échanges direct, topic, headers) | par sujet et clé de partition |
| Ordre | par file, perdu avec plusieurs consommateurs | par partition, conservé dans un groupe |
| Parallélisme | nombre de consommateurs | nombre de partitions |
| Relance, DLQ, priorité, requête-réponse | fournis (TTL, DLX, x-max-priority, reply-to) | à construire (sujets de relance, sujets DLQ) |
| Point fort | distribution de tâches, motifs d'intégration | flux d'événements volumineux, historique, plusieurs lecteurs |

# Partie 10 - Garanties de livraison {: .saut}

## 10.1 Les trois garanties

| Garantie | Définition | Risque accepté |
|---|---|---|
| **Au plus une fois** (at most once) | un message est livré 0 ou 1 fois | **perte** |
| **Au moins une fois** (at least once) | un message est livré 1 fois ou plus | **doublon** |
| **Exactement une fois** (exactly once) | un message produit son effet une seule fois | aucun, mais coût et périmètre limités |

Un message peut être perdu ou dupliqué à chacune des trois étapes de son trajet :

```flux Trois étapes, trois risques
Producteur -> Broker : 1. envoi ; Broker -> Stockage : 2. conservation ; Broker -> Consommateur : 3. remise et traitement
```

1. **Envoi** : le producteur ne reçoit pas la confirmation (coupure réseau) ; s'il ne réessaie pas, le message peut être perdu ; s'il réessaie, il peut être en double.
2. **Conservation** : un message non persistant, ou écrit sur un seul noeud qui tombe en panne, est perdu.
3. **Remise et traitement** : tout dépend du moment où le consommateur confirme (acquittement ou commit) par rapport à son traitement.

## 10.2 Côté consommateur : l'ordre traitement-confirmation

```seq Confirmer AVANT de traiter : au plus une fois
participants: Broker, Consommateur
Broker ->> Consommateur: message M
Consommateur --> Broker: confirmation de M
note Consommateur: panne avant la fin du traitement
bloc: au redémarrage, M n'est pas relivré : il est perdu
```

```seq Confirmer APRES le traitement : au moins une fois
participants: Broker, Consommateur
Broker ->> Consommateur: message M
note Consommateur: traitement terminé (effet appliqué)
note Consommateur: panne avant la confirmation
bloc: au redémarrage, M est relivré : l'effet risque d'être appliqué deux fois
Broker ->> Consommateur: message M (à nouveau)
```

Il n'existe pas d'ordre qui évite à la fois la perte et le doublon, car la panne peut survenir entre les deux opérations. La plupart des systèmes choisissent **au moins une fois**, et rendent les doublons inoffensifs.

## 10.3 « Exactement une fois » en pratique

Garantir qu'un message n'est **livré** qu'une fois sur un réseau qui peut perdre des messages est impossible en général. Ce que l'on peut obtenir, c'est qu'il ne produise son **effet** qu'une fois. Plusieurs techniques s'additionnent :

- **traitement idempotent** : le consommateur enregistre l'identifiant des messages traités et ignore un message déjà vu ; ou l'opération est idempotente par nature (« fixer le statut à PAYEE » plutôt que « ajouter 10 euros »). Pour que ce soit fiable, l'enregistrement de l'identifiant et l'effet doivent être **atomiques** (dans la même transaction de base de données) ;
- **producteur idempotent** : élimine les doublons dus aux relances du producteur (Kafka, et déduplication des files FIFO d'Amazon SQS sur un intervalle de 5 minutes) ;
- **transactions Kafka** : pour un traitement « lire dans Kafka, calculer, écrire dans Kafka », la production des résultats et le commit des offsets lus sont faits dans une même transaction ; les consommateurs en aval lisent en mode `read_committed`. Cette garantie ne couvre que ce qui reste **dans** Kafka : un appel à un service externe ou une écriture en base n'en font pas partie ;
- **boîte d'envoi transactionnelle** (transactional outbox) : pour publier un message **et** modifier une base de données de façon atomique, on écrit le message dans une table de la même base, dans la même transaction, puis un processus séparé le publie (au moins une fois).

::: encadre
**Formule à retenir.** En pratique, « exactement une fois » = **au moins une fois** + **traitement idempotent**.
:::

## 10.4 Garanties selon les modèles

| Modèle | Garantie par défaut | Pour faire mieux |
|---|---|---|
| REST | aucune : en cas d'erreur réseau, le client ignore si la requête a été traitée | relance des méthodes idempotentes ; pour POST, une clé d'idempotence envoyée par le client et mémorisée par le serveur |
| gRPC | idem REST ; statut `UNAVAILABLE` signalant qu'une relance est sûre | relances configurables, idempotence côté serveur |
| WebSocket | aucune (au plus une fois) : un message en vol lors d'une coupure est perdu | accusés de réception et numéros de séquence applicatifs |
| SSE | reprise par `Last-Event-ID` si le serveur la gère | rejouer depuis l'identifiant reçu |
| Webhook | au moins une fois (relances du fournisseur) | identifiant d'événement, traitement idempotent |
| RabbitMQ | au moins une fois avec acquittement manuel, messages persistants et confirmations de publication ; au plus une fois avec acquittement automatique | idempotence du consommateur |
| Kafka | au moins une fois avec commit après traitement ; au plus une fois avec commit avant | producteur idempotent, transactions, idempotence du consommateur |

# Partie 11 - Synthèse : choisir un modèle de communication {: .saut}

| Besoin | Modèle | Technologie |
|---|---|---|
| lire ou modifier une ressource, API publique ou mobile | synchrone bloquant | REST sur HTTP |
| réponse volumineuse produite progressivement | synchrone non bloquant | REST réactif (NDJSON), flux serveur gRPC |
| appels internes fréquents, faible latence, contrat strict | synchrone | gRPC unary |
| flux continu dans les deux sens entre services | non bloquant, bidirectionnel | gRPC bidirectionnel |
| pousser des mises à jour vers un navigateur | non bloquant, serveur vers client | SSE |
| dialogue temps réel avec un navigateur | full-duplex | WebSocket |
| être prévenu par un partenaire externe | asynchrone, rappel | webhook |
| distribuer des tâches entre travailleurs, relances, priorité | asynchrone, point à point | RabbitMQ (files) |
| annoncer des événements à plusieurs services, historique, gros volume | asynchrone, publish/subscribe | Kafka |
| intégrer des applications hétérogènes existantes | selon le cas, souvent messagerie | broker, adaptateurs, traducteurs |

Un système réel combine plusieurs modèles : une API REST reçoit la commande (synchrone, le client attend une confirmation), publie un événement « commande payée » dans Kafka (asynchrone, plusieurs abonnés), dont un consommateur dépose une tâche de préparation dans RabbitMQ (point à point avec relances), pendant qu'un tableau de bord suit l'avancement par SSE ou WebSocket.

# Références

- Enterprise Integration Patterns : https://www.enterpriseintegrationpatterns.com/
- Dead Letter Channel : https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html
- CloudEvents : https://cloudevents.io/
- AMQP : https://www.amqp.org/ ; MQTT 5.0 (OASIS) : https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html
- Jakarta Messaging : https://jakarta.ee/specifications/messaging/
- RabbitMQ, concepts AMQP 0-9-1 : https://www.rabbitmq.com/tutorials/amqp-concepts
- RabbitMQ, acquittements et confirmations : https://www.rabbitmq.com/docs/confirms
- RabbitMQ, prefetch : https://www.rabbitmq.com/docs/consumer-prefetch
- RabbitMQ, dead lettering : https://www.rabbitmq.com/docs/dlx ; TTL : https://www.rabbitmq.com/docs/ttl
- RabbitMQ, priorités : https://www.rabbitmq.com/docs/priority ; direct reply-to : https://www.rabbitmq.com/docs/direct-reply-to
- RabbitMQ, files quorum : https://www.rabbitmq.com/docs/quorum-queues ; streams : https://www.rabbitmq.com/docs/streams
- Apache Kafka, documentation : https://kafka.apache.org/documentation/
- Apache Kafka 4.0 : https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/
- KafkaJS : https://kafka.js.org/docs/getting-started ; Confluent JavaScript client : https://github.com/confluentinc/confluent-kafka-javascript
- Apache ActiveMQ : https://activemq.apache.org/
- Amazon SQS : https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html
- Amazon SQS, traitement exactement une fois (FIFO) : https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html
- Amazon SNS : https://docs.aws.amazon.com/sns/latest/dg/welcome.html
- AsyncAPI (description de contrats asynchrones) : https://www.asyncapi.com/docs
