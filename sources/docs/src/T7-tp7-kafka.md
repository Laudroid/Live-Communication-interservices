---
titre: TP7 - Kafka, modèle publish/subscribe
sous_titre: Partitions et clés, groupes de consommateurs, garanties de livraison face aux pannes
entete: TP7 - Kafka publish/subscribe
public: apprenant
sommaire: non
meta: Jour 3 après-midi - durée 1 h 30 - individuel ou binôme
---

# Objectifs

- Créer un sujet partitionné et publier des événements avec une **clé** qui garantit l'ordre par commande.
- Observer la répartition des partitions **au sein d'un groupe** et la diffusion **entre groupes**.
- Provoquer de vraies **pannes** de consommateur et constater les garanties **au moins une fois** et **au plus une fois**, puis rendre le traitement **idempotent**.

Notions mobilisées : cours jour 3, parties 9 et 10.

# Démarrage de Kafka

```text
$ docker compose up -d --wait kafka
```

Le broker écoute sur `localhost:9092`. La création automatique de sujets est désactivée : votre code doit créer le sujet.

# Fichiers fournis

```text
tp7-kafka/src/config.ts               client Kafka, SUJET, PARTITIONS (3), type Evenement
tp7-kafka/src/evenements.ts           squelette : creerSujet, creerProducteur, publierCycles, demarrerConsommateur
tp7-kafka/src/demo.ts                 outil : init, publier, publier-cycle, consommer (voir son en-tête)
tp7-kafka/src/consommateur-panne.ts   squelette du consommateur qui tombe en panne (partie C)
```

Format d'un événement (`Evenement`) :

| Champ | Contenu |
|---|---|
| `idEvenement` | `<commandeId>-<sequence>`, par exemple `C00001-0` |
| `commandeId` | identifiant de la commande |
| `type` | `COMMANDE_CREEE`, `COMMANDE_PAYEE` ou `COMMANDE_EXPEDIEE` |
| `sequence` | 0, 1 ou 2 (dans cet ordre) |
| `horodatage` | date ISO de production |

# Travail demandé

## Partie A - Sujet, producteur, clé (25 min)

1. `creerSujet()` crée le sujet `SUJET` avec `PARTITIONS` partitions et un facteur de réplication de 1, s'il n'existe pas.
2. `creerProducteur()` crée et connecte un producteur **idempotent**.
3. `publierCycles(p, commandeIds)` publie, pour chaque commande, ses trois événements dans l'ordre des séquences. Les événements d'une même commande doivent toujours être lus dans l'ordre ; le type d'événement est aussi transmis dans un en-tête. Les envois attendent la confirmation de tous les réplicas synchronisés.
4. `$ npx tsx tp7-kafka/src/demo.ts init` puis `$ npx tsx tp7-kafka/src/demo.ts publier 30`.

## Partie B - Groupes de consommateurs (25 min)

1. `demarrerConsommateur(groupId, traiter, mode)` : consommateur du groupe, lecture depuis le début du sujet, **commit manuel** de l'offset ; en mode `apres-traitement`, le commit suit le traitement ; en mode `avant-traitement`, il le précède.
2. Dans trois terminaux, lancez deux instances du groupe `facturation` (`F1`, `F2`) et une instance du groupe `statistiques` (`S1`) :

```text
$ npx tsx tp7-kafka/src/demo.ts consommer facturation F1
$ npx tsx tp7-kafka/src/demo.ts consommer facturation F2
$ npx tsx tp7-kafka/src/demo.ts consommer statistiques S1
```

3. Publiez de nouveaux cycles et observez : quelles partitions lit chaque instance ? Combien d'événements reçoit chaque groupe ? Arrêtez `F2` : que se passe-t-il pour `F1` après quelques secondes ? Lancez une troisième, puis une quatrième instance de `facturation` : que fait la quatrième ?
4. Vérifiez sur la sortie de `S1` que, pour chaque commande, les trois événements arrivent dans l'ordre, et qu'une même commande vient toujours de la même partition.

## Partie C - Pannes et garanties de livraison (40 min)

Le fichier `consommateur-panne.ts` lit les événements d'**une** commande et écrit chaque événement traité dans un **journal** (fichier texte, une ligne par événement), qui joue le rôle d'une base de données. Avec l'option `panne`, le processus s'arrête **brutalement** (`process.exit(1)`) en traitant l'événement de séquence 1.

1. Complétez le gestionnaire `eachMessage` : selon `mode`, commit puis effet, ou effet puis commit ; arrêt brutal au bon endroit si `panne` est demandé ; avec l'option `idempotent`, un événement déjà présent dans le journal n'est pas retraité (le processus affiche `IGNORE <id>`).
2. Pour chaque scénario, publiez un cycle pour une **nouvelle** commande, lancez le consommateur avec un **nouveau** nom de groupe et un **nouveau** journal, une première fois avec `panne`, puis une seconde fois sans :

| Scénario | Mode | Options | A observer dans le journal |
|---|---|---|---|
| 1 | `apres-traitement` | `panne` | |
| 2 | `apres-traitement` | `panne idempotent` | |
| 3 | `avant-traitement` | `panne` | |

Exemple pour le scénario 1 :

```text
$ npx tsx tp7-kafka/src/demo.ts publier-cycle D00001
$ npx tsx tp7-kafka/src/consommateur-panne.ts doublon-1 apres-traitement D00001 journal-1.txt panne
$ npx tsx tp7-kafka/src/consommateur-panne.ts doublon-1 apres-traitement D00001 journal-1.txt
```

Le second lancement peut attendre une dizaine de secondes avant de recevoir les messages : le groupe attend que le membre disparu soit déclaré mort (délai de session) avant de réattribuer les partitions.

3. Pour chaque scénario, nommez la garantie obtenue et expliquez le contenu du journal.

# Critères de réussite

| N° | Observation | Résultat attendu |
|---|---|---|
| 1 | 30 cycles publiés, groupe `facturation` à deux instances | 90 événements distincts reçus au total par le groupe, partagés entre les deux instances |
| 2 | groupe `statistiques` | reçoit lui aussi les 90 événements |
| 3 | pour chaque commande | séquences 0, 1, 2 dans l'ordre, une seule partition par commande |
| 4 | 4 instances dans un groupe, sujet de 3 partitions | une instance ne reçoit rien |
| 5 | scénario 1 | journal : `-0`, `-1`, `-1`, `-2` (un doublon) |
| 6 | scénario 2 | journal : `-0`, `-1`, `-2` ; le second lancement affiche `IGNORE` pour l'événement de séquence 1 |
| 7 | scénario 3 | journal : `-0`, `-2` (un événement perdu) |

# Livrables

Dans `tp7-kafka/` : le code ; les trois journaux ; `REPONSES.md` ; `USAGE-IA.md`.

# Questions (REPONSES.md)

1. Pourquoi la clé de partition doit-elle être l'identifiant de la commande, et pas l'identifiant de l'événement ?
2. Le traitement idempotent du scénario 2 lit le journal puis y écrit. Que pourrait-il se passer si le processus s'arrêtait entre les deux ? Comment une vraie base de données permet-elle d'éviter ce problème ?
3. Que faut-il faire pour qu'un nouveau service de fidélité, déployé demain, traite tous les événements depuis le début ? Serait-ce possible avec RabbitMQ et des files classiques ?
4. Que vous apporterait une transaction Kafka dans ce TP ? Que ne vous apporterait-elle pas ?
5. Faites le lien avec le TP6 : quelle garantie de livraison obteniez-vous dans la partie A, et comment la rendre « effectivement exactement une fois » ?
