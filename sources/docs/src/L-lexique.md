---
titre: Lexique
sous_titre: Termes techniques du cours, classés par ordre alphabétique
entete: Lexique
public: apprenant
sommaire: non
meta: Mastère 1 - document de référence pour les trois jours
---

Les termes anglais usuels sont indiqués entre parenthèses. Le renvoi « voir » signale un terme défini ailleurs dans ce lexique. La dernière colonne indique la partie du cours où la notion est développée.

| Terme | Définition | Partie |
|---|---|---|
| **Accept** | en-tête HTTP par lequel le client indique les types de contenu qu'il accepte en réponse ; base de la négociation de contenu | 2.1, 4.3 |
| **Acquittement** (ack) | confirmation envoyée par un consommateur au broker : le message est traité et peut être supprimé | 8.3 |
| **Adaptateur** (adapter) | composant qui traduit l'interface ou le format d'un système vers ceux attendus par un autre | 1.6, 4.3 |
| **AMQP** (Advanced Message Queuing Protocol) | protocole de messagerie binaire ; la version 0-9-1 est celle de RabbitMQ, la version 1.0 est une norme OASIS et ISO distincte | 7.3 |
| **Annulation** | interruption volontaire d'un appel en cours ; en RxJS, provoquée par le désabonnement ; en gRPC, par `cancel()` | 3.4, 5.5 |
| **API** (Application Programming Interface) | ensemble des opérations qu'un logiciel expose à d'autres logiciels, et leur contrat | 1.1 |
| **Asynchrone** | se dit d'une communication où l'émetteur n'attend pas le traitement du message ; un intermédiaire le conserve | 1.3 |
| **Au moins une fois** (at least once) | garantie de livraison : aucun message perdu, doublons possibles | 10.1 |
| **Au plus une fois** (at most once) | garantie de livraison : aucun doublon, pertes possibles | 10.1 |
| **Back-pressure** (contre-pression) | mécanisme par lequel un consommateur signale à un producteur trop rapide de ralentir | 3.5, 4.2 |
| **Battement de coeur** (heartbeat) | message périodique (ping) qui vérifie qu'une connexion longue est toujours vivante | 6.4 |
| **Bidirectionnel** | se dit d'un échange où les deux parties émettent ; voir full-duplex | 5.4, 6.4 |
| **Bloquant** | dans ce cours : l'appelant attend la réponse complète avant de continuer | 1.3 |
| **Broker** | logiciel intermédiaire qui reçoit, conserve et remet les messages (RabbitMQ, Kafka) | 7.1 |
| **Canal** (channel) | connexion logique légère multiplexée sur une connexion AMQP | 8.2 |
| **Changement cassant** (breaking change) | modification d'un contrat qui oblige les clients existants à évoluer | 4.3 |
| **Clé de partition** | clé d'un enregistrement Kafka ; détermine sa partition, donc l'ordre relatif | 9.2 |
| **Clé de routage** (routing key) | étiquette d'un message AMQP, comparée aux liaisons par l'échange | 8.2 |
| **CloudEvents** | spécification d'une enveloppe commune pour décrire des événements | 7.2 |
| **Cohérence à terme** (eventual consistency) | tous les services finissent par voir le même état, sans garantie d'instant | 1.4 |
| **Commit d'offset** | enregistrement, par un groupe de consommateurs Kafka, de la position atteinte dans une partition | 9.2, 10.2 |
| **Consommateur** (consumer) | programme qui reçoit et traite des messages | 7.1 |
| **Consommateurs concurrents** (competing consumers) | plusieurs consommateurs d'une même file qui se partagent les messages | 8.1 |
| **Contrat d'interface** | description formelle des échanges entre services (OpenAPI, `.proto`, WSDL, AsyncAPI) | 1.2 |
| **Contrôle de flux** (flow control) | mécanisme protocolaire par lequel un récepteur limite le volume que l'émetteur peut envoyer (TCP, HTTP/2) | 5.2 |
| **Correlation id** (identifiant de corrélation) | identifiant qui relie une réponse à sa requête, ou les messages d'un même traitement | 7.2, 8.3 |
| **Couplage** | degré de dépendance entre deux services : temporel, de localisation, de format | 1.2 |
| **Couche anticorruption** | traduction placée à la frontière d'un service pour isoler son modèle de celui d'un système externe | 1.6 |
| **Dead-letter exchange** (DLX, échange de lettres mortes) | échange RabbitMQ vers lequel une file envoie ses messages refusés, expirés ou en excès | 8.3 |
| **Dead-letter queue** (DLQ, file des lettres mortes) | file où l'on range les messages qui ne peuvent pas être traités, pour analyse | 8.3 |
| **Délai maximal** (timeout) | durée au-delà de laquelle un appel est considéré comme échoué | 4.1 |
| **Deprecation** | en-tête HTTP (RFC 9745) signalant qu'une ressource est ou sera dépréciée | 4.3 |
| **Désérialisation** | reconstruction d'une structure de données à partir d'octets reçus | 1.1 |
| **Direct reply-to** | pseudo-file RabbitMQ `amq.rabbitmq.reply-to` qui permet de recevoir des réponses sans créer de file | 8.3 |
| **Disjoncteur** (circuit breaker) | composant qui cesse temporairement d'appeler une dépendance après plusieurs échecs | 4.1 |
| **Disponibilité** | proportion du temps pendant laquelle un service répond | 1.4 |
| **Echange** (exchange) | élément RabbitMQ qui reçoit les messages publiés et les route vers des files (direct, fanout, topic, headers) | 8.2 |
| **Echéance** (deadline) | instant limite fixé par un client gRPC pour un appel | 5.5 |
| **EAI** (Enterprise Application Integration) | intégration d'applications d'entreprise autonomes et hétérogènes | 1.6 |
| **Endpoint** | voir point de terminaison | 4.1 |
| **ESB** (Enterprise Service Bus) | plateforme centrale d'intégration qui assure routage, traduction et orchestration entre applications | 1.6 |
| **ETag** | en-tête HTTP identifiant une version d'une représentation ; sert au cache et aux requêtes conditionnelles | 2.1 |
| **Evénement** | message qui annonce un fait accompli, sans destinataire désigné | 7.2 |
| **EventSource** | objet du navigateur qui consomme un flux SSE et se reconnecte automatiquement | 6.2 |
| **Exactement une fois** (exactly once) | garantie selon laquelle un message ne produit son effet qu'une fois ; en pratique, au moins une fois plus traitement idempotent | 10.3 |
| **Expiration** (TTL, time-to-live) | durée de vie d'un message ou des messages d'une file | 8.3 |
| **FIFO** (First In, First Out) | premier entré, premier sorti : ordre de remise d'une file | 8.1 |
| **File** (queue) | destination qui conserve les messages jusqu'à leur consommation par un seul consommateur | 8.1 |
| **Flux** (stream) | suite de valeurs produites dans le temps ; en HTTP/2, échange numéroté multiplexé sur une connexion | 3.1, 5.2 |
| **Froid / chaud** (cold / hot) | un Observable froid démarre sa production à chaque abonnement ; un chaud produit indépendamment des abonnés | 3.3 |
| **Full-duplex** | les deux côtés d'une connexion peuvent émettre simultanément | 6.4 |
| **gRPC** | cadre d'appel de procédure distante fondé sur HTTP/2 et Protocol Buffers | 5.1 |
| **gRPC-Web** | variante de gRPC utilisable depuis un navigateur, via une passerelle | 5.1 |
| **Groupe de consommateurs** (consumer group) | ensemble de consommateurs Kafka qui se partagent les partitions d'un sujet | 9.2 |
| **HAL** (Hypertext Application Language) | format de représentation JSON avec liens (`_links`) et ressources incluses (`_embedded`) | 2.4 |
| **HATEOAS** | hypermédia comme moteur de l'état de l'application : le client progresse en suivant les liens fournis par le serveur | 2.4 |
| **HTTP/2** | version binaire d'HTTP avec flux multiplexés, compression d'en-têtes et contrôle de flux | 5.2 |
| **Idempotent** | dont l'exécution répétée produit le même effet qu'une exécution unique | 2.1, 10.3 |
| **Interopérabilité** | capacité de systèmes hétérogènes à dialoguer | 1.4 |
| **ISR** (in-sync replicas) | réplicas d'une partition Kafka à jour avec le leader | 9.2 |
| **Journal** (log) | structure en ajout seul où les enregistrements sont conservés dans l'ordre d'écriture | 9.2 |
| **KRaft** | protocole de consensus intégré à Kafka pour gérer les métadonnées, sans ZooKeeper (seul mode depuis Kafka 4.0) | 9.2 |
| **Lag** (retard) | écart entre le dernier offset écrit et l'offset commité d'un groupe | 9.2 |
| **Latence** | durée d'un échange, de l'envoi à la réception de la réponse | 1.4 |
| **Lecteur tolérant** (tolerant reader) | client qui ignore les champs inconnus et ne lit que ce dont il a besoin | 4.3 |
| **Liaison** (binding) | règle qui relie un échange à une file dans RabbitMQ | 8.2 |
| **Long polling** (interrogation longue) | requête maintenue ouverte par le serveur jusqu'à ce qu'il ait une information | 6.1 |
| **Message** | unité d'information échangée, composée de métadonnées et d'un corps | 7.2 |
| **Métadonnées gRPC** | paires clé-valeur transmises avec un appel (authentification, traçage) | 5.5 |
| **MOM** (Message-Oriented Middleware) | voir système orienté messages | 7.1 |
| **MQTT** | protocole léger de publish/subscribe pour objets connectés | 7.3 |
| **Multiplexage** | transport de plusieurs échanges entrelacés sur une même connexion | 5.2 |
| **NDJSON** (Newline Delimited JSON) | format de flux : un document JSON par ligne | 4.2 |
| **Négociation de contenu** | choix du format de réponse selon les en-têtes de la requête (`Accept`) | 2.1, 4.3 |
| **Non bloquant** | se dit d'un traitement qui ne retient aucune ressource pendant l'attente d'une entrée-sortie | 1.3, 4.1 |
| **Observable** | flux de valeurs asynchrones de RxJS, auquel on s'abonne | 3.3 |
| **Observer** (patron) | patron de conception : un sujet notifie ses observateurs de ses changements | 3.2 |
| **Offset** | position d'un enregistrement dans une partition Kafka | 9.2 |
| **OpenAPI** | format de description des API HTTP | 2.6 |
| **Opérateur** | fonction RxJS qui transforme un Observable en un autre (map, filter, mergeMap...) | 3.4 |
| **Partition** | subdivision ordonnée d'un sujet Kafka | 9.2 |
| **Persistance** (message) | écriture d'un message sur disque pour qu'il survive au redémarrage du broker | 7.2, 8.2 |
| **Point à point** | modèle où chaque message est remis à un seul consommateur | 8.1 |
| **Point de terminaison** (endpoint) | URI et méthode exposées par une API | 4.1 |
| **Prefetch** (préchargement) | nombre maximal de messages non acquittés qu'un consommateur RabbitMQ peut détenir | 8.3 |
| **Priorité** | propriété d'un message qui modifie son ordre de remise dans une file de priorité | 8.3 |
| **Problem Details** | format normalisé des erreurs HTTP (RFC 9457), type `application/problem+json` | 2.5 |
| **Producteur** (producer) | programme qui émet des messages | 7.1 |
| **Producteur idempotent** | producteur Kafka dont les envois relancés ne créent pas de doublons | 9.2, 10.3 |
| **Protocol Buffers** (Protobuf) | langage de description et format de sérialisation binaire de Google | 5.3 |
| **Publish/subscribe** (publication-abonnement) | modèle où chaque abonné reçoit sa copie de chaque message publié | 9.1 |
| **Rééquilibrage** (rebalance) | réattribution des partitions entre les membres d'un groupe de consommateurs | 9.2 |
| **Relance** (retry) | nouvelle tentative après un échec, de préférence après une attente | 4.1, 8.3 |
| **Repli** (fallback) | réponse dégradée fournie quand une dépendance a échoué | 4.1 |
| **Reply-to** | propriété d'un message indiquant où envoyer la réponse | 7.2, 8.3 |
| **Représentation** | état d'une ressource à un instant, dans un format donné | 2.2 |
| **Requête-réponse** (request-reply) | échange où une requête attend une réponse corrélée | 8.3 |
| **Ressource** | toute chose nommable exposée par une API REST, identifiée par une URI | 2.2 |
| **REST** | style d'architecture défini par Roy Fielding : ressources, représentations, interface uniforme, sans état | 2.2 |
| **Rétention** | durée ou volume de conservation des enregistrements d'un sujet Kafka | 9.2 |
| **Richardson (modèle de maturité)** | grille en quatre niveaux (0 à 3) qui situe une API par rapport à REST | 2.3 |
| **RPC** (Remote Procedure Call) | appel de procédure distante : un service distant est présenté comme des fonctions | 5.1 |
| **RxJS** | bibliothèque de programmation réactive pour JavaScript et TypeScript | 3.3 |
| **Scalabilité** | capacité à absorber davantage de charge en ajoutant des ressources | 1.4 |
| **Sérialisation** | transformation d'une structure de données en octets (JSON, XML, Protobuf) | 1.1 |
| **Service amont** | service dont dépend un service pour produire sa réponse | 4.1 |
| **SOAP** | protocole d'échange de messages XML dans une enveloppe, décrit par un WSDL | 2.6 |
| **SSE** (Server-Sent Events) | flux d'événements texte du serveur vers le client sur une réponse HTTP maintenue ouverte | 6.2 |
| **Stateful** (avec état) | se dit d'une communication où le serveur garde un contexte par client (WebSocket) | 6.4 |
| **Statut gRPC** | code de fin d'un appel gRPC (OK, INVALID_ARGUMENT, NOT_FOUND, UNAVAILABLE...) | 5.5 |
| **Subject** | objet RxJS à la fois Observable et Observer, qui diffuse les valeurs poussées à ses abonnés | 3.3 |
| **Subscription** (abonnement) | lien actif entre un Observable et un Observer, rompu par `unsubscribe()` | 3.3 |
| **Sujet** (topic) | destination de publish/subscribe ; chez Kafka, flux nommé découpé en partitions | 9.1 |
| **Sunset** | en-tête HTTP (RFC 8594) indiquant la date à laquelle une ressource cessera de répondre | 4.3 |
| **Synchrone** | se dit d'une communication où l'appelant attend une réponse de l'appelé | 1.3 |
| **Système orienté messages** | logiciel intermédiaire de transport et de conservation de messages | 7.1 |
| **Teardown** (nettoyage) | fonction exécutée à la fin d'un abonnement RxJS pour libérer les ressources | 3.3 |
| **Transactional outbox** (boîte d'envoi transactionnelle) | motif : écrire le message dans la base, dans la même transaction que l'effet, puis le publier | 10.3 |
| **Unary** | mode gRPC à une requête et une réponse | 5.4 |
| **URI** (Uniform Resource Identifier) | identifiant d'une ressource, par exemple `/livres/978-2-07` | 2.2 |
| **Varint** | codage d'entier de longueur variable utilisé par Protobuf | 5.3 |
| **Vary** | en-tête HTTP indiquant aux caches quels en-têtes de requête ont influencé la réponse | 2.1, 4.3 |
| **Versionnement** | gestion de plusieurs versions d'un contrat d'API (URI, en-tête, type de média) | 4.3 |
| **Webhook** | rappel HTTP d'un serveur vers une URL enregistrée par un autre serveur | 6.3 |
| **WebSocket** | protocole de connexion permanente full-duplex ouvert par une poignée de main HTTP (RFC 6455) | 6.4 |
| **WSDL** (Web Services Description Language) | langage XML de description des services SOAP | 2.6 |
| **x-death** | en-tête ajouté par RabbitMQ à un message passé par un dead-letter exchange, avec le nombre de passages | 8.3 |
