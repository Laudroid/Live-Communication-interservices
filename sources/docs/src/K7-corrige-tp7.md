---
titre: Corrigé TP7 - Kafka publish/subscribe
sous_titre: Solution de référence testée sur Kafka 4.1.1, journaux attendus, réponses aux questions
entete: Corrigé TP7
public: formateur
sommaire: non
meta: Document formateur - ne pas distribuer
---

# Résultat de la solution de référence

`npx tsx tp7-kafka/verifier.ts` (Kafka 4.1.1 en mode KRaft dans Docker, KafkaJS 2.2.4) : **6 contrôles sur 6**. Durées observées : environ 7 s pour que deux instances d'un groupe neuf se partagent les partitions ; 10 à 16 s par scénario de panne, l'essentiel étant le délai de session (10 s) avant réattribution des partitions du membre disparu.

| Scénario | Journal obtenu |
|---|---|
| 1, commit après traitement, panne | `D00001-0, D00001-1, D00001-1, D00001-2` |
| 2, idem + idempotent | `I00001-0, I00001-1, I00001-2` ; le second lancement affiche `IGNORE I00001-1` |
| 3, commit avant traitement, panne | `P00001-0, P00001-2` |

# Un piège découvert pendant la préparation

::: attention
**Une exception n'est pas une panne.** Une première version du contrôle simulait la panne en levant une exception dans `eachMessage`. KafkaJS relit alors le message **localement** et le repasse au gestionnaire, quel que soit l'offset commité : le scénario « commit avant traitement » ne perdait rien. Seul un **arrêt du processus** suivi d'un redémarrage montre l'effet de l'offset commité. C'est pourquoi la partie C utilise `process.exit(1)` dans un processus séparé.

Autre piège : appeler `consumer.disconnect()` **à l'intérieur** de `eachMessage` bloque (la déconnexion attend la fin du gestionnaire). Le squelette fourni se déconnecte via `setImmediate`.
:::

# Points clés de la solution

- Producteur `idempotent: true` avec `maxInFlightRequests: 1` ; envoi avec `acks: -1` ; clé = `commandeId`, en-tête `type-evenement`.
- `creerSujet` : `admin.createTopics` avec `waitForLeaders: true`, seulement si le sujet n'existe pas.
- Consommateur : `autoCommit: false` et `commitOffsets` avec l'offset **suivant** (`offset + 1`, calculé en `BigInt` car les offsets sont des chaînes représentant des entiers 64 bits).
- Partie C : l'ordre des trois opérations (commit, effet, arrêt) **est** la réponse. Idempotence : test de présence de l'identifiant dans le journal avant l'effet.

# Code de référence

<<< ref/tp7-kafka/src/evenements.ts

<<< ref/tp7-kafka/src/consommateur-panne.ts

# Observations attendues (partie B)

- Avec deux instances de `facturation` et 3 partitions : une instance lit 2 partitions, l'autre 1 (répartition décidée au rééquilibrage).
- `statistiques` reçoit tout, indépendamment.
- Arrêt de `F2` (Ctrl+C, déconnexion propre) : rééquilibrage rapide, `F1` reprend toutes les partitions. Un arrêt brutal (fermeture du terminal) attend le délai de session.
- 4 instances pour 3 partitions : une instance n'a aucune partition.

# Réponses aux questions

1. L'ordre n'est garanti que **dans une partition**. Avec la clé `commandeId`, les trois événements d'une commande vont dans la même partition, donc sont lus dans l'ordre. Avec `idEvenement`, chaque événement aurait une clé différente : ils seraient répartis entre les partitions, et un consommateur pourrait lire `COMMANDE_EXPEDIEE` avant `COMMANDE_CREEE`.
2. Si le processus s'arrête **après** la lecture du journal et **avant** l'écriture, l'événement n'est pas encore marqué : il sera retraité au redémarrage, ce qui est correct. Le vrai risque est entre l'**effet** et l'**enregistrement de l'identifiant** quand ce sont deux opérations distinctes (ici, une seule écriture fait les deux). Avec une base de données, on écrit l'effet **et** l'identifiant traité dans la **même transaction** (ou on utilise une contrainte d'unicité sur l'identifiant) : les deux réussissent ou échouent ensemble.
3. Le déployer avec un **nouveau groupe** et `fromBeginning: true` : il lit tout ce que la **rétention** conserve encore. Avec RabbitMQ et des files classiques, c'est impossible : les messages acquittés ont été supprimés, et la nouvelle file liée à l'échange ne reçoit que les messages publiés après sa création (les streams RabbitMQ, eux, le permettent).
4. Une transaction Kafka permettrait, dans un traitement « lire, calculer, **écrire dans Kafka** », de rendre atomiques la production des résultats et le commit de l'offset lu (exactement une fois **dans** Kafka). Elle n'apporterait rien pour l'effet sur le **journal** (un système externe) : celui-ci reste « au moins une fois » et exige l'idempotence.
5. TP6 partie A : acquittement manuel après traitement, donc **au moins une fois**. Pour obtenir « effectivement exactement une fois » : identifiant de message (`messageId`) mémorisé par le consommateur avec l'effet, dans la même transaction, et ignoré s'il est déjà vu.

# Erreurs fréquentes

| Symptôme | Cause |
|---|---|
| `This server does not host this topic-partition` | sujet non créé (création automatique désactivée) |
| événements d'une commande dans le désordre | pas de clé, ou clé = identifiant d'événement |
| rien n'est relu au second lancement | même groupe déjà commité, ou commit de `offset` au lieu de `offset + 1` (doublon systématique du dernier message dans l'autre cas) |
| le second lancement attend longtemps | délai de session du membre disparu (normal, environ 10 s) |
| `TimeoutNegativeWarning` affiché | avertissement de KafkaJS sous Node.js 24, sans conséquence observée |
| processus qui ne se termine pas | `disconnect()` appelé dans `eachMessage` |

# Grille d'observation formative (non notée)

| Critère | Acquis | En cours | Non acquis |
|---|---|---|---|
| Sujet partitionné, producteur idempotent, clé correcte | | | |
| Groupes : partage dans un groupe, diffusion entre groupes, expliqués | | | |
| Commit manuel correct (offset suivant) | | | |
| Trois scénarios de panne reproduits et interprétés | | | |
| Lien avec les garanties du cours et du TP6 | | | |
| `USAGE-IA.md` | | | |
