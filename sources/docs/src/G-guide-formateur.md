---
titre: Guide formateur
sous_titre: Déroulé minuté, prérequis techniques, conduite des séquences, pièges fréquents, grilles d'observation
entete: Guide formateur
public: formateur
meta: Document formateur - ne pas distribuer - Mastère 1, 12 apprenants, 3 jours de 7 h (8h30-12h00, 13h00-16h30)
---

# Vue d'ensemble

| Elément | Valeur |
|---|---|
| Public | Mastère 1, 12 apprenants, bases REST acquises en année précédente |
| Durée | 3 jours, 21 h (8h30-12h00 et 13h00-16h30) |
| Pile imposée | Node.js et TypeScript (tsx), Fastify, RxJS, @grpc/grpc-js, ws, amqplib, KafkaJS ; RabbitMQ 4 et Kafka 4.1 via Docker Compose |
| Organisation pédagogique | 9 séquences de cours, 1 atelier, 1 quiz diagnostic, 1 exercice, 7 TP indépendants |
| Evaluation | aucune note ; grilles d'observation formative par TP ; `USAGE-IA.md` à chaque TP |
| Postes | ordinateurs personnels des apprenants (Windows, macOS, Linux) avec Docker |

**Pauses.** Les demi-journées de 3 h 30 ne prévoient pas de créneau de pause séparé. Prenez une pause de 10 à 15 minutes au milieu de chaque demi-journée, de préférence pendant un TP (chacun avance à son rythme) ; les durées de TP du déroulé l'intègrent.

# Contenu du kit

| Archive apprenant | Archive formateur (en plus) |
|---|---|
| fiche de prérequis et d'installation | corrigés des 7 TP (PDF) |
| cours des jours 1, 2 et 3 (PDF) | code de référence complet et testé (`ref/`) |
| lexique (PDF) | `verifier-tout.sh` : 55 contrôles automatiques |
| 7 fiches de TP (PDF) | guide formateur (ce document) |
| supports projetables des 3 jours (HTML) | journal de vérification (PDF) |
| squelettes de code, `docker-compose.yml`, `outils/` | |

Les supports projetables sont des fichiers HTML autonomes, sans dépendance réseau : flèches du clavier, Espace, Début et Fin pour naviguer ; le numéro de diapositive est dans l'adresse (`#12`) ; Ctrl+P avec le format paysage permet d'en imprimer une version.

# Préparation

## Dix jours avant

- Envoyer aux apprenants l'**archive apprenant** et demander de suivre la fiche de prérequis : installation, `npm install`, téléchargement des deux images Docker, script `node outils/verifier-poste.mjs`. Demander un retour en cas de ligne `[KO]`.
- Vérifier avec le service informatique de l'établissement que le réseau de la salle autorise : `registry.npmjs.org`, Docker Hub (`registry-1.docker.io`, `auth.docker.io`, `production.cloudflare.docker.com`), les connexions WebSocket et les réponses en flux (certains proxys mettent en mémoire tampon les réponses longues, ce qui fausse le TP2 et SSE).

## La veille

- Sur votre poste : `npm install` dans `ref/`, puis `bash verifier-tout.sh` (environ 2 minutes 30 ; tout doit passer). Sous Windows, lancez les vérificateurs un par un avec `npx tsx tp1-rest/verifier.ts`, etc.
- Ouvrir les trois supports HTML dans le navigateur de la salle et tester le vidéoprojecteur (format 16/9).
- Tester `tp5-websocket/client.html` dans un navigateur avec le serveur de référence (point non testé pendant la préparation).
- Préparer un dossier de secours sur clé USB : archive apprenant, archive `node_modules` pour Windows et macOS, et images Docker exportées (`docker save rabbitmq:4-management apache/kafka:4.1.1 -o images.tar`), à recharger avec `docker load -i images.tar`.

::: attention
**Limite de Docker Hub.** Sans compte, Docker Hub limite à **100 téléchargements par période de 6 heures et par adresse IP** (200 avec un compte personnel gratuit ; documentation Docker Hub consultée le 4 décembre 2026). Toute la salle sort souvent par une même adresse IP, partagée avec d'autres salles : faites télécharger les images à domicile, ou distribuez le fichier `images.tar`.
:::

# Déroulé minuté

## Jour 1 - Modèles, REST, programmation réactive

| Horaire | Durée | Séquence | Support | Activité |
|---|---|---|---|---|
| 8h30-9h00 | 0 h 30 | Accueil | J1 diapositives 1 à 4 | tour de table, objectifs, vérification des postes |
| 9h00-10h15 | 1 h 15 | C1 Communication interservices | J1 5 à 16 ; cours partie 1 | exposé dialogué, démonstration `outils/mesure-latence.ts` |
| 10h15-10h45 | 0 h 30 | Atelier cas d'usage | J1 17 | binômes 15 min, restitution 15 min |
| 10h45-11h00 | 0 h 15 | Quiz diagnostic REST | J1 18 et 19 | à main levée (questions plus bas) |
| 11h00-12h00 | 1 h 00 | C2 REST et HTTP | J1 20 à 28 ; cours partie 2 | exposé, démonstration curl |
| 13h00-13h15 | 0 h 15 | Outils du TP1 | J1 29 et 30 ; cours 2.8 | démonstration Fastify, Postman |
| 13h15-15h30 | 2 h 15 | TP1 API REST niveau 3 | fiche TP1 | individuel ou binôme |
| 15h30-16h15 | 0 h 45 | C3 Programmation réactive | J1 31 à 38 ; cours partie 3 | exposé, démonstrations RxJS en direct |
| 16h15-16h30 | 0 h 15 | Exercice RxJS, bilan | J1 39 et 40 ; cours 3.7 | individuel, correction rapide |

## Jour 2 - REST réactif, versions, gRPC, WebSocket

| Horaire | Durée | Séquence | Support | Activité |
|---|---|---|---|---|
| 8h30-8h45 | 0 h 15 | Programme, rappel réactif, présentation du TP2 | J2 1 à 9 ; cours 4.1 et 4.2 | exposé court |
| 8h45-10h00 | 1 h 15 | TP2 API REST réactive | fiche TP2 | la partie C peut être passée |
| 10h00-10h10 | 0 h 10 | Versions d'API | J2 10 à 14 ; cours 4.3 | exposé court |
| 10h10-10h45 | 0 h 35 | TP3 Versions | fiche TP3 | individuel ou binôme |
| 10h45-11h45 | 1 h 00 | C4 gRPC | J2 15 à 25 ; cours partie 5 | exposé, échange avantages et inconvénients |
| 11h45-12h00 | 0 h 15 | Echauffement gRPC unary | J2 26 ; fiche TP4 étape 1 | individuel |
| 13h00-14h45 | 1 h 45 | TP4 Télémétrie gRPC | J2 27 ; fiche TP4 | individuel ou binôme |
| 14h45-15h30 | 0 h 45 | C5 WebSocket, SSE, webhooks | J2 28 à 36 ; cours partie 6 | exposé, démonstration navigateur |
| 15h30-16h30 | 1 h 00 | TP5 Chat WebSocket, bilan | J2 37 et 38 ; fiche TP5 | binômes conseillés (deux onglets, deux pseudos) |

Le plan validé prévoit 1 h 30 pour le TP2 et 0 h 45 pour le TP3, présentations comprises : les exposés courts de 8h30 et 10h00 sont pris sur ces durées.

## Jour 3 - Messages, RabbitMQ, Kafka, garanties

| Horaire | Durée | Séquence | Support | Activité |
|---|---|---|---|---|
| 8h30-9h30 | 1 h 00 | C6 Systèmes de messages | J3 1 à 9 ; cours partie 7 | exposé ; démarrer les brokers dès 8h30 |
| 9h30-10h00 | 0 h 30 | C7 Point à point et RabbitMQ | J3 10 à 18 ; cours partie 8 | exposé, démonstration de la console |
| 10h00-12h00 | 2 h 00 | TP6 RabbitMQ | J3 19 ; fiche TP6 | individuel ou binôme |
| 13h00-13h45 | 0 h 45 | C8 Publish/subscribe et Kafka | J3 20 à 26 ; cours partie 9 | exposé |
| 13h45-15h15 | 1 h 30 | TP7 Kafka | J3 27 ; fiche TP7 | plusieurs terminaux nécessaires |
| 15h15-16h00 | 0 h 45 | C9 Garanties de livraison | J3 28 à 32 ; cours partie 10 | exposé appuyé sur les journaux du TP7 |
| 16h00-16h30 | 0 h 30 | Synthèse et bilan | J3 33 à 36 ; cours partie 11 | tableau de décision construit avec le groupe, retour sur l'atelier du jour 1, bilan de la formation |

## Contrôle des durées

| Jour | Matin | Après-midi | Total |
|---|---|---|---|
| 1 | 0 h 30 + 1 h 15 + 0 h 30 + 0 h 15 + 1 h 00 = 3 h 30 | 0 h 15 + 2 h 15 + 0 h 45 + 0 h 15 = 3 h 30 | **7 h 00** |
| 2 | 0 h 15 + 1 h 15 + 0 h 10 + 0 h 35 + 1 h 00 + 0 h 15 = 3 h 30 | 1 h 45 + 0 h 45 + 1 h 00 = 3 h 30 | **7 h 00** |
| 3 | 1 h 00 + 0 h 30 + 2 h 00 = 3 h 30 | 0 h 45 + 1 h 30 + 0 h 45 + 0 h 30 = 3 h 30 | **7 h 00** |
| Total | | | **21 h 00** |

# Conduite des séquences

Les corrections détaillées du quiz, de l'atelier, de l'exercice RxJS, de l'échauffement gRPC et de la synthèse du jour 3 (explications, erreurs fréquentes, code de référence et sorties obtenues) sont regroupées dans le document **Corrigé des ateliers, quiz et exercices**. Les tableaux ci-dessous en sont l'aide-mémoire.

## Jour 1 - Quiz diagnostic REST (15 min)

Questions posées à l'oral, réponses à main levée. Objectif : repérer les notions à reprendre pendant C2, pas évaluer.

| N° | Question | Réponse attendue |
|---|---|---|
| 1 | Quelle méthode pour remplacer entièrement une ressource ? | PUT |
| 2 | PUT est-il idempotent ? POST ? | PUT oui, POST non |
| 3 | Code de réponse d'une création réussie, et en-tête associé ? | 201, `Location` |
| 4 | Différence entre 401 et 403 ? | 401 non authentifié ; 403 authentifié mais non autorisé |
| 5 | Que signifie « sans état » pour une API REST ? | le serveur ne garde pas de session entre deux requêtes |
| 6 | Quel en-tête indique le format du corps envoyé ? Le format souhaité en réponse ? | `Content-Type` ; `Accept` |
| 7 | Une ressource introuvable : quel code ? Une erreur imprévue du serveur ? | 404 ; 500 |
| 8 | GET peut-il modifier des données ? | non : méthode sûre |
| 9 | A quoi sert un `ETag` ? | identifier une version : cache et requêtes conditionnelles |
| 10 | Avez-vous déjà entendu parler de HATEOAS ou de HAL ? | sert à doser la partie 2.4 |

Si plus de la moitié du groupe hésite sur les questions 2, 3 et 6, reprenez le tableau des méthodes et les en-têtes en détail avant le modèle de Richardson.

## Jour 1 - Atelier des cas d'usage : éléments de réponse

Il n'y a pas de réponse unique : valorisez l'argumentation par les caractéristiques architecturales.

| Cas | Modèle et technologie conseillés | Caractéristique déterminante | Risque principal |
|---|---|---|---|
| 1 détail d'une commande sur mobile | synchrone, REST (cache HTTP) | interopérabilité, simplicité | latence du réseau mobile, sur-récupération |
| 2 courriel après paiement | asynchrone, file (RabbitMQ) ou événement | fiabilité, découplage (le serveur de courriel peut être lent) | doublon de courriel : traitement idempotent |
| 3 5 000 capteurs, une mesure par seconde | flux : gRPC bidirectionnel ou MQTT vers Kafka | performance, débit, back-pressure | saturation, perte de mesures |
| 4 position des livreurs en direct | SSE (lecture seule) ou WebSocket | réactivité | connexions longues à faire passer à l'échelle |
| 5 trois services réagissent à un paiement | asynchrone, publish/subscribe (Kafka ou échange fanout) | découplage, évolutivité (ajouter un abonné) | désordre, doublons |
| 6 banque partenaire | webhook signé | interopérabilité entre organisations | sécurité (signature), doublons |
| 7 progiciel comptable et CRM | intégration d'applications : adaptateurs, traducteurs, souvent messagerie ou transfert de fichiers | interopérabilité, robustesse | formats hétérogènes, couplage au schéma |
| 8 prix et taux de change | synchrone (REST ou gRPC) avec cache, délai maximal et repli | performance, disponibilité | propagation de pannes, latence |

## Jour 1 - Exercice RxJS : réponses (vérifiées par exécution)

1. `interval(200).pipe(take(10), map(i => i * i))` : 0, 1, 4, 9, 16, 25, 36, 49, 64, 81 puis « fini » (`complete`).
2. `scan((a, v) => a + v, 0)` : 3, 11, 12, 21, 25, 32 ; `reduce` avec la même fonction : 32 seulement.
3. Avec `timer(ms).pipe(map(() => nom))` : `forkJoin` dure environ **300 ms** (301 ms mesurées), les trois appels étant simultanés ; `concat` environ **600 ms** (605 ms mesurées), la somme.
4. `Subject` : O1 et O2 reçoivent a, b, c, d ; O3 ne reçoit que d. `ReplaySubject(2)` : O3 reçoit b et c dès son abonnement, puis d.
5. Avec une source qui émet 1 puis 2 sans se terminer, `take(1)` affiche « valeur 1 » puis « nettoyage » : le désabonnement déclenché par `take` exécute la fonction de nettoyage.

## Conduite des TP

- Lancez chaque TP en **projetant les critères de réussite** de la fiche : ce sont les objectifs observables.
- Au premier tiers du TP, faites le tour des postes : un apprenant qui n'a pas encore démarré le serveur a un problème d'environnement, pas de compréhension.
- Les corrigés sont des documents formateur : vous pouvez projeter un **extrait** du code de référence en fin de TP pour discuter un choix, mais ne distribuez pas les fichiers `ref/`.
- Les TP1, TP2 et TP3 portent sur la même API : un apprenant qui n'a pas terminé le TP1 peut faire le TP2 et le TP3, dont les squelettes sont autonomes.
- **USAGE-IA.md** : rappelez-le 15 minutes avant la fin de chaque TP. Lisez quelques fichiers et ouvrez un court échange : une réponse d'IA refusée et son motif sont plus instructifs qu'une réponse acceptée. Signalez en particulier les erreurs connues des assistants sur ce sujet : API RabbitMQ antérieures à la version 4 (files non durables, réplication des files classiques), confusion entre KafkaJS et le client Java, oubli de `defer` avant `retry`, mauvaise valeur de l'en-tête `Deprecation`.

# Prérequis techniques et pièges fréquents

## Environnement

| Problème | Symptôme | Solution |
|---|---|---|
| Node.js trop ancien | `fetch`, `WebSocket` ou `Readable.from` absents ; erreurs de syntaxe | Node.js 22 ou plus récent (24 ou 26 LTS conseillées) |
| commande `curl` sous PowerShell | `Invoke-WebRequest` répond à la place | utiliser `curl.exe` |
| chemin du kit avec espaces ou accents | erreurs de résolution de modules | déplacer le kit |
| port occupé | `EADDRINUSE` | variable `PORT`, ou arrêter le processus |
| Docker Desktop arrêté | `Cannot connect to the Docker daemon` | démarrer Docker Desktop ; sous Windows, vérifier WSL 2 |
| `docker-compose` (avec tiret) | commande introuvable ou version 1 | `docker compose` |
| proxy de l'établissement | `npm install` ou `docker pull` bloqués | configuration proxy, ou dossier de secours |
| proxy qui met les réponses en tampon | flux NDJSON ou SSE reçus d'un bloc | tester en local (127.0.0.1), signaler au service informatique |

## Pièges observés pendant la préparation

| TP | Piège | Explication |
|---|---|---|
| tous | lancement direct d'un fichier sous Windows | la comparaison `import.meta.url === 'file://' + process.argv[1]` échoue sous Windows ; les squelettes utilisent `commun/lancement.ts` (`pathToFileURL`) |
| TP1 | 400 au lieu de 415 | Fastify accepte `text/plain` par défaut |
| TP2 | relances sans effet | `from(promesse)` au lieu de `defer` (1 appel au lieu de 3, vérifié) |
| TP2 | valeurs de back-pressure variables | elles dépendent des tampons TCP du système : comparer les ordres de grandeur, pas les valeurs |
| TP3 | horodatage de dépréciation faux d'un an | erreur commise pendant la préparation et détectée par la vérification dans l'autre sens |
| TP4 | statut d'erreur d'un flux serveur jamais reçu | `call.destroy(erreur)` au lieu de `call.emit('error', {code, details})` |
| TP4 | moyenne glissante calculée à la main | une erreur de calcul (horodatage 8 au lieu de 7) a été faite pendant la préparation : faire écrire le tableau |
| TP6 | erreur 541 à la connexion | RabbitMQ 4.x refuse les files non durables et non exclusives |
| TP6 | erreur 406 au deuxième appel RPC | un seul consommateur direct reply-to par canal |
| TP6 | prefetch 10 : messages traités en parallèle | gestionnaire asynchrone : amqplib n'attend pas sa fin ; prefetch borne la concurrence |
| TP6 | plantage à la fermeture d'un canal pendant un traitement | `ack` ou `nack` sur un canal fermé lève une exception |
| TP6 | erreur 406 `inequivalent arg` | file redéclarée avec d'autres arguments |
| TP7 | « panne » par exception sans effet | KafkaJS rejoue localement ; seule une vraie fin de processus montre l'effet de l'offset commité |
| TP7 | processus bloqué en fin de cycle | `disconnect()` dans `eachMessage` |
| TP7 | second lancement lent (10 à 16 s) | délai de session avant réattribution des partitions |
| TP7 | `TimeoutNegativeWarning` | avertissement de KafkaJS sous Node.js 24, sans conséquence observée |
| TP7 | `This server does not host this topic-partition` | sujet absent, création automatique désactivée dans le `docker-compose.yml` |

# Grille d'observation formative de la formation

A remplir pour chaque apprenant en fin de jour 3, à partir des grilles par TP (dans les corrigés). Elle n'a pas de valeur de note : elle sert à l'entretien de fin de formation.

| Compétence (objectifs du syllabus) | Acquis | En cours | Non acquis | Appui (TP, questions) |
|---|---|---|---|---|
| Différencier synchrone bloquant, non bloquant, asynchrone | | | | atelier, TP2, TP7 |
| Identifier forces et faiblesses selon les caractéristiques architecturales | | | | atelier, questions des TP |
| REST de niveau 3, erreurs normalisées, versions | | | | TP1, TP3 |
| Programmation réactive : composition, annulation, back-pressure | | | | TP2, TP4, TP5 |
| gRPC : contrat, modes, statuts | | | | TP4 |
| WebSocket : connexion avec état, robustesse | | | | TP5 |
| Point à point : acquittement, relance, DLQ, request-reply | | | | TP6 |
| Publish/subscribe : partitions, groupes, garanties | | | | TP7 |
| Choisir et justifier un modèle pour un besoin donné | | | | synthèse |
| Usage réfléchi et déclaré de l'IA | | | | `USAGE-IA.md` |
