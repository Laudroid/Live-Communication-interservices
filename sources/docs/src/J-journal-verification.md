---
titre: Journal de vérification
sous_titre: Ce qui a été exécuté, mesuré et vérifié à la source, ce qui ne l'a pas été
entete: Journal de vérification
public: formateur
meta: Document formateur - préparation du 4 décembre 2026
---

# Environnement de préparation

| Elément | Version |
|---|---|
| Système | Amazon Linux 2023, x86_64, 2 processeurs, 4 Go de mémoire |
| Node.js | 24.23.0 (principal) ; 22.23.5 et 26.14.0 (contrôles de compatibilité) |
| npm | 11.21.3 |
| Docker Engine et Compose | 25.0.18, Compose 2.32.4 |
| RabbitMQ | 4.4.1 (image `rabbitmq:4-management`) |
| Kafka | 4.1.1 (image `apache/kafka:4.1.1`, mode KRaft, un noeud) |
| Paquets npm | typescript 7.0.2, tsx 4.23.15, fastify 5.12.8, rxjs 7.8.2, @grpc/grpc-js 1.14.7, @grpc/proto-loader 0.8.1, ws 8.23.1, amqplib 2.4.3 (types intégrés), kafkajs 2.2.4, @types/node 24, @types/ws 8.18 |

Statut LTS de Node.js au 4 décembre 2026 (source : index officiel nodejs.org/dist) : 22 « Jod », 24 « Krypton », 26 « Lithium ».

# Code : exécutions

| Contrôle | Résultat |
|---|---|
| typage du code de référence (`tsc -p .`, TypeScript 7.0.2) | sans erreur |
| typage des squelettes | sans erreur |
| démarrage des squelettes TP1 à TP5 | les cinq serveurs démarrent et écoutent |
| `verifier-tout.sh` sous Node.js 24.23 | 55 contrôles sur 55 : TP1 9/9, TP2 7/7, TP3 6/6, TP4 9/9, TP5 9/9, TP6 9/9, TP7 6/6 |
| mêmes vérificateurs sous Node.js 22.23.5 | 55 sur 55 |
| mêmes vérificateurs sous Node.js 26.14.0 | 55 sur 55 |
| outils fournis (`demo.ts` des TP6 et TP7, `comparer.ts`, `/diagnostic`, `/pannes`) | exécutés avec le code de référence |
| `outils/verifier-poste.mjs` | exécuté sous Linux ; signale correctement les ports occupés par les conteneurs |

# Mesures citées dans les documents

Toutes les valeurs proviennent d'exécutions sur l'environnement ci-dessus. Ce sont des **ordres de grandeur** propres à cette machine.

| Valeur | Méthode | Où elle est citée |
|---|---|---|
| appel de fonction : 1,5 à 2 ns | `outils/mesure-latence.ts`, 10 millions d'appels, moyenne, 3 exécutions ; boucle optimisée par le compilateur JIT | cours J1 1.1, support J1 |
| HTTP sur 127.0.0.1 : 0,18 à 0,23 ms en médiane | même script, médiane de 2 000 requêtes après 200 d'échauffement, 3 exécutions ; 99e centile entre 0,55 et 6,9 ms | cours J1 1.1 |
| synthèse parallèle : 202 à 203 ms | vérificateur TP2, une mesure par exécution, 2 exécutions | corrigé TP2 |
| synthèse avec livraison lente : 1 004 à 1 008 ms | idem | corrigé TP2 |
| back-pressure : 12 359 à 12 977 lignes produites | vérificateur TP2 (pause de 1 s) et `curl --limit-rate 50k` (8 s) ; dépend des tampons TCP | fiche et corrigé TP2 |
| contre-exemple poussé : tampon de 10,7 Mo pour 50 000 lignes | `writableLength` maximal, 2 exécutions | corrigé TP2 |
| Protobuf 26 octets contre JSON 74 octets | protobufjs `encode` et `JSON.stringify`, message `Releve` de l'exemple (horodatage 1773561600000) | cours J2 5.3, support J2 |
| encodage de 150 : `08 96 01` | protobufjs | cours J2 5.3 |
| `Sec-WebSocket-Accept` de l'exemple de la RFC 6455 | `crypto.createHash('sha1')` | cours J2 6.4 |
| gRPC, serveur arrêté : statut 14 en 46 ms | appel unary vers un port fermé | corrigé TP4 |
| RabbitMQ, prefetch 1 : A 5, B 15 en 1,5 s ; prefetch 10 : 10 et 10 en 0,3 s | script d'expérience, 20 messages, 300 et 100 ms par message | corrigé TP6 |
| RabbitMQ, relance réussie après 503 à 504 ms | vérificateur TP6 | corrigé TP6 |
| Kafka, deux instances d'un groupe : 2 partitions et 1 partition | outil `demo.ts`, 30 cycles | corrigé TP7 |
| Kafka, reprise après panne : 10 à 16 s par scénario | vérificateur TP7 | corrigé TP7, guide |
| images Docker : 136 et 232 Mo compressés (amd64), 283 et 429 Mo sur disque | API de Docker Hub, `docker image ls` | fiche de prérequis |
| `highWaterMark` par défaut : 65 536 octets, 16 objets | `stream.getDefaultHighWaterMark` sous Node.js 24 | cours J1 3.5 |
| réponses de l'exercice RxJS : forkJoin 301 à 302 ms, concat 603 à 605 ms | `ref/exercices/essai-rx.ts`, 3 exécutions le 6 décembre 2026 | guide formateur, corrigé des activités |
| échauffement gRPC : statuts 6 et 3 ; 4 DEADLINE_EXCEEDED après 2 016 ms ; 2 UNKNOWN sur exception ; 12 UNIMPLEMENTED sur méthode mal nommée | appels du client de référence vers le serveur de référence et vers des serveurs de test, une exécution | corrigé des activités |

# Calculs recalculés par script

| Valeur | Vérification |
|---|---|
| 25 commandes ; statuts : 7 PAYEE, 6 EXPEDIEE, 6 ANNULEE, 6 CREEE | `creerDepot()` |
| totaux de C00001 (27 950), C00002 (92 650), C00003 (31 960) | `total(fabriquerCommande(n))` |
| total des 50 premières commandes PAYEE : 1 814 240 | recalcul indépendant dans le vérificateur TP2 |
| frais de port 490, 640, 940 | vérificateur TP6 |
| moyennes glissantes du critère 4 du TP4 | vérificateur TP4 et tableau du corrigé |
| `@1796083200` = 2026-12-01T00:00:00Z ; `@1767225600` = 2026-01-01T00:00:00Z | `new Date(x * 1000)` |
| 30 juin 2027 : mercredi ; 31 décembre 2026 : jeudi | `toUTCString()` |
| disponibilité 99,9 % x 99,9 % = 99,8 % ; 8,8 h et 17,5 h par an | calcul (0,1 % et 0,1999 % de 8 760 h) |
| durées des séquences : 3 h 30 par demi-journée, 21 h au total | tableau de contrôle du guide |

# Erreurs détectées et corrigées pendant la préparation

| Erreur | Comment elle a été détectée |
|---|---|
| horodatage `Deprecation` d'un an trop tôt (`@1764547200`, 2025) | conversion inverse |
| total de C00002 écrit 81 610 au lieu de 92 650 | recalcul par script |
| moyenne glissante : dépassement placé à l'horodatage 8 au lieu de 7 | test automatique |
| seuil `highWaterMark` indiqué à 16 Ko | mesure : 64 Ko depuis Node.js 22 |
| taille des images Docker surestimée (700 Mo) | API Docker Hub |
| file non durable refusée par RabbitMQ 4.4 (erreur 541) | exécution |
| deux consommateurs direct reply-to sur un canal (erreur 406) | exécution |
| statut d'erreur non transmis par `call.destroy` sur un flux gRPC | exécution (test bloqué) |
| « panne » Kafka par exception sans effet sur l'offset | exécution |
| interblocage de `disconnect()` dans `eachMessage` | exécution |
| plantage à l'acquittement sur un canal fermé | expérience du prefetch |
| comparaison `import.meta.url` incompatible avec Windows | relecture ; remplacée par `pathToFileURL` (non exécuté sous Windows, voir plus bas) |
| horodatage de l'exemple Protobuf du cours identique à la valeur attendue au TP3 | audit des fuites entre documents ; exemple remplacé |
| marqueurs SVG des schémas invisibles dans les diapositives masquées | contrôle visuel dans un navigateur |

# Faits vérifiés à la source

| Fait | Source |
|---|---|
| Kafka 4.0 (18 mars 2025) fonctionne sans ZooKeeper, KRaft seul ; anciennes versions de protocole retirées | annonce et notes de mise à jour, kafka.apache.org |
| KafkaJS 2.2.4 publié le 27 février 2023 (dernière version) ; KafkaJS fonctionne avec Kafka 4.1.1 pour les usages du cours | registre npm ; exécution |
| `@confluentinc/kafka-javascript` maintenu (1.11.1 publié le 3 décembre 2026) | registre npm |
| files classiques : priorités de 1 à 255, petite valeur recommandée ; files quorum : priorités strictes 0-31 depuis 4.3, limite de 20 livraisons depuis 4.0, comptage modifié en 4.3 ; réplication des files classiques supprimée en 4.0 | documentation RabbitMQ (priority, quorum-queues) |
| SQS FIFO : déduplication sur 5 minutes ; rétention SQS jusqu'à 14 jours | documentation AWS |
| Docker Hub : 100 téléchargements par 6 h et par IP sans compte, 200 avec compte personnel | documentation Docker Hub |
| RFC 9745 (mars 2025), format `@` + secondes | rfc-editor.org |
| contenus des RFC 9110, 9112, 9113, 9114, 9457, 6455, 8441, 8594, 8288, 6838, 5829, 6570 | rfc-editor.org (liens testés) |

# Liens

Les 63 adresses distinctes citées dans les documents et les supports ont été testées le 4 décembre 2026 (requête HTTP avec suivi des redirections) : **63 réponses 200**. Les adresses d'exemple (`*.example`, `localhost`) sont exclues.

# Ce qui n'a pas pu être vérifié

::: attention
- **Windows et macOS** : le kit, les squelettes et `verifier-poste.mjs` n'ont été exécutés que sous Linux. Le code n'utilise que des API multiplateformes de Node.js et le lancement direct passe par `pathToFileURL`, mais aucun essai réel n'a été fait. A tester sur un poste de chaque système avant la session.
- **Processeurs ARM (Mac Apple Silicon)** : les images `rabbitmq:4-management` et `apache/kafka:4.1.1` existent en arm64 sur Docker Hub (vérifié par l'API), mais n'ont pas été exécutées.
- **Navigateur** : `client.html` (TP5) et `EventSource` n'ont pas été testés contre le serveur, le navigateur disponible ne pouvant pas joindre le serveur local. L'extension SSE a été testée avec un client HTTP Node.js. Les supports projetables ont été contrôlés dans un navigateur Chromium : aucun débordement sur les 114 diapositives, rendu sans erreur de console.
- **Postman** : aucune collection n'a été exécutée dans Postman ; les tests de la collection d'exemple du corrigé TP1 sont donnés à titre indicatif.
- **Réseau de la salle** : proxy, filtrage de WebSocket, mise en tampon des réponses en flux et limite de Docker Hub restent à confirmer avec le service informatique.
- **Charge réelle** : aucune mesure n'a été faite avec 12 postes simultanés ni sur un réseau physique.
:::

# Hypothèses retenues lors de la validation du plan

1. Versions : Node.js 22 ou plus récent, TypeScript, Fastify 5, RxJS 7, @grpc/grpc-js, ws, amqplib, KafkaJS ; RabbitMQ 4 et Kafka 4.1 en mode KRaft.
2. Node.js installé sur chaque poste ; Docker sert uniquement aux brokers.
3. « Bloquant » désigne le point de vue du client qui attend la réponse complète ; « réactif » un traitement en flux avec back-pressure.
4. RxJS n'offre pas de back-pressure pilotée par le consommateur : elle est montrée avec les flux Node.js et le contrôle de flux de HTTP/2.
5. Postman, avec Bruno ou curl en solution de secours.
