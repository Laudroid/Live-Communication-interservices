---
titre: Corrigé des ateliers, quiz et exercices
sous_titre: Quiz diagnostic REST, atelier des cas d'usage, exercice RxJS, échauffement gRPC, synthèse du jour 3
entete: Corrigé des activités
public: formateur
sommaire: oui
meta: Document formateur - ne pas distribuer - les questions des TP sont corrigées dans les corrigés TP1 à TP7
---

# Mode d'emploi

Ce document rassemble les corrections de toutes les activités conduites **hors TP**. Les apprenants disposent des énoncés dans leur cours et sur les supports projetables ; ce document ne leur est pas distribué.

| Activité | Moment | Durée | Enoncé apprenant | Forme |
|---|---|---|---|---|
| A. Quiz diagnostic REST | jour 1, 10h45-11h00 | 15 min | support J1, diapositive 19 | oral, à main levée, non noté |
| B. Atelier des cas d'usage | jour 1, 10h15-10h45 | 30 min | cours J1, partie 1.5 ; support J1, diapositive 17 | binômes 15 min, restitution 15 min |
| C. Exercice RxJS | jour 1, 16h15-16h30 | 15 min | cours J1, partie 3.7 ; support J1, diapositive 39 | individuel |
| D. Echauffement gRPC | jour 2, 11h45-12h00 | 15 min | fiche TP4, étape 1 ; support J2, diapositive 26 | individuel |
| E. Tableau de décision et retour sur l'atelier | jour 3, 16h00-16h30 | 30 min | cours J3, partie 11 ; support J3, diapositive 34 | collectif |

Les questions de fin de TP (fichiers `REPONSES.md`) sont corrigées dans les corrigés TP1 à TP7 ; l'annexe indique où les trouver.

**Vérification.** Les réponses de l'exercice RxJS et de l'échauffement gRPC ont été obtenues **par exécution** du code de référence (Node.js 24.23, RxJS 7.8.2, @grpc/grpc-js 1.14.7), le 6 décembre 2026. Les éléments de réponse du quiz s'appuient sur la RFC 9110 et sur les parties correspondantes du cours. L'atelier n'a pas de réponse unique : les propositions ci-dessous sont des réponses de référence argumentées.

# A. Quiz diagnostic REST

## Objectif et conduite

Le quiz se place **avant** la partie 2 du cours : il ne vérifie pas un enseignement donné, il mesure ce qui est acquis de l'année précédente pour doser la suite de la matinée. Posez chaque question, laissez 10 secondes, faites lever la main par option, puis donnez la réponse en une phrase. Ne développez pas : la partie 2 du cours le fera.

Notez au tableau le nombre approximatif de bonnes réponses par question. Règle de décision proposée : si **moins de la moitié** du groupe répond juste aux questions 2, 3 ou 6, reprenez en détail le tableau des méthodes et le tableau des en-têtes (cours 2.1) avant d'aborder le modèle de Richardson.

## Questions et réponses

| N° | Question | Réponse attendue | Explication courte | Cours |
|---|---|---|---|---|
| 1 | Quelle méthode pour remplacer entièrement une ressource ? | **PUT** | PATCH modifie partiellement ; POST crée ou déclenche un traitement | 2.1 |
| 2 | PUT est-il idempotent ? Et POST ? | **PUT oui, POST non** | envoyer deux fois le même PUT laisse la ressource dans le même état ; deux POST créent en général deux ressources | 2.1 |
| 3 | Code de réponse d'une création réussie, et en-tête associé ? | **201 Created, en-tête `Location`** | `Location` donne l'URI de la ressource créée | 2.1 |
| 4 | Différence entre 401 et 403 ? | **401 : non authentifié ; 403 : authentifié mais non autorisé** | 401 invite à s'identifier ; 403 refuse même après identification | 2.5 |
| 5 | Que signifie « sans état » pour une API REST ? | **le serveur ne garde pas de contexte de session entre deux requêtes** | chaque requête porte toute l'information nécessaire ; conséquence : répartition de charge facile | 2.2 |
| 6 | Quel en-tête indique le format du corps envoyé ? Le format souhaité en réponse ? | **`Content-Type` ; `Accept`** | un format non accepté par le serveur donne 415, une réponse impossible dans le format demandé donne 406 | 2.1 |
| 7 | Une ressource introuvable : quel code ? Une erreur imprévue du serveur ? | **404 ; 500** | 4xx : faute du client ; 5xx : faute du serveur | 2.5 |
| 8 | GET peut-il modifier des données ? | **non, GET est une méthode sûre** | un GET peut être relancé, mis en cache, préchargé : il ne doit pas avoir d'effet | 2.1 |
| 9 | A quoi sert un `ETag` ? | **identifier une version d'une représentation** | sert au cache (`If-None-Match`, réponse 304) et au contrôle de concurrence (`If-Match`, réponse 412) | 2.1 |
| 10 | Avez-vous déjà entendu parler de HATEOAS ou de HAL ? | pas de bonne réponse | question de sondage : sert à doser la partie 2.4 | 2.4 |

## Réponses erronées fréquentes et réponse à donner

| Question | Réponse erronée attendue | Ce qu'il faut dire |
|---|---|---|
| 1 | « POST » ou « UPDATE » | UPDATE n'existe pas en HTTP ; POST n'a pas de sémantique de remplacement |
| 2 | « POST est idempotent si on renvoie la même chose » | l'idempotence porte sur l'**effet** sur le serveur, pas sur la réponse |
| 2 | « DELETE n'est pas idempotent car le second renvoie 404 » | même raison : l'état du serveur est le même après un ou deux DELETE |
| 3 | « 200 » | accepté par les clients, mais 201 avec `Location` est le code prévu |
| 4 | « 403 quand le mot de passe est faux » | un mot de passe faux, c'est une authentification invalide : 401 |
| 5 | « pas de base de données » | sans état concerne la **session** entre requêtes, pas les données métier |
| 9 | « un jeton d'authentification » | confusion avec un jeton d'accès ; l'ETag est une étiquette de version |

# B. Atelier des cas d'usage

## Conduite

- **Consigne** (cours 1.5) : pour chaque situation, indiquer le modèle, la technologie, la caractéristique architecturale déterminante et le risque principal.
- **Binômes, 15 minutes** : faites traiter les huit situations, ou répartissez-les (deux binômes par paire de situations) si le groupe est lent.
- **Restitution, 15 minutes** : un binôme présente, les autres complètent ou contestent. Construisez au tableau une grille à quatre colonnes.
- **Le matin du jour 1, les apprenants ne connaissent pas encore** gRPC, WebSocket, SSE, RabbitMQ ou Kafka en détail. Acceptez des réponses au niveau du **modèle** (« une file », « un abonnement à des événements », « une connexion permanente ») : le nom exact de la technologie est un bonus. Gardez la grille : elle sera reprise au jour 3 (activité E).

## Critères pour apprécier une réponse

Une réponse est solide si elle :

1. part de la **question métier** : l'appelant a-t-il besoin du résultat pour continuer ? combien de destinataires ? quel volume ? quel délai ? que se passe-t-il en cas de perte ou de doublon ?
2. nomme une **caractéristique architecturale** du cours (performance, fiabilité, disponibilité, scalabilité, interopérabilité, sécurité, évolutivité, observabilité) ;
3. identifie un **risque** concret et, si possible, la parade.

## Eléments de réponse par situation

### 1. Une application mobile affiche le détail d'une commande

| Rubrique | Référence |
|---|---|
| Modèle | synchrone : l'utilisateur attend l'affichage |
| Technologie | REST sur HTTP (`GET /commandes/{id}`) |
| Caractéristique déterminante | interopérabilité (client mobile, langage quelconque) ; performance perçue grâce au cache HTTP (`ETag`, `Cache-Control`) |
| Risque principal | latence et coupures du réseau mobile ; sur-récupération de données inutiles |
| Parade | réponse compacte, cache, délai maximal côté client, relance possible car GET est idempotent |
| Réponses acceptables aussi | GraphQL (hors programme) pour limiter la sur-récupération |
| A contester | une file de messages : le client attend la réponse, l'asynchrone n'apporte rien |

### 2. Un courriel de confirmation après chaque paiement

| Rubrique | Référence |
|---|---|
| Modèle | asynchrone, point à point : le paiement ne doit pas attendre l'envoi du courriel |
| Technologie | file de messages (RabbitMQ) ; ou abonnement à l'événement « paiement accepté » (Kafka) si d'autres services en ont besoin |
| Caractéristique déterminante | fiabilité et découplage : le serveur de courriel peut être lent ou en panne sans bloquer le paiement |
| Risque principal | **courriel envoyé deux fois** (livraison au moins une fois) ou jamais (message perdu) |
| Parade | file durable, messages persistants, acquittement après envoi, identifiant de message pour dédupliquer, file d'erreurs (DLQ) |
| A contester | appel synchrone au service de courriel dans la requête de paiement : sa panne ferait échouer le paiement |

### 3. 5 000 capteurs, une mesure par seconde

| Rubrique | Référence |
|---|---|
| Ordre de grandeur | 5 000 mesures par seconde, soit 18 millions par heure et 432 millions par jour |
| Modèle | flux continu, non bloquant ; ingestion asynchrone |
| Technologie | gRPC en flux (client ou bidirectionnel) vers un service d'ingestion ; ou MQTT, protocole léger des objets connectés, relayé vers Kafka |
| Caractéristique déterminante | performance (débit), scalabilité |
| Risque principal | saturation du service de supervision ; perte de mesures ; coût d'une requête HTTP par mesure |
| Parade | connexions longues, envoi par lots, back-pressure, partitionnement par identifiant de capteur |
| A contester | un `POST` REST par mesure : 5 000 requêtes par seconde, chacune avec ses en-têtes |

Calcul : 5 000 x 3 600 = 18 000 000 ; 18 000 000 x 24 = 432 000 000.

### 4. Position des livreurs en direct sur un tableau de bord

| Rubrique | Référence |
|---|---|
| Modèle | le serveur pousse vers le navigateur, sans requête du client à chaque mise à jour |
| Technologie | **SSE** suffit si le tableau de bord ne fait que lire ; WebSocket si le navigateur envoie aussi (consignes au livreur, discussion) |
| Caractéristique déterminante | performance perçue (réactivité) |
| Risque principal | connexions permanentes : nombre de connexions par serveur, reconnexion après coupure, état à resynchroniser |
| Parade | SSE avec reconnexion automatique et `Last-Event-ID` ; diffusion entre instances par un broker |
| A contester | interrogation toutes les secondes (polling) : charge inutile, latence d'une période |

### 5. Facturation, analyse et fidélité réagissent à chaque commande payée

| Rubrique | Référence |
|---|---|
| Modèle | asynchrone, **publish/subscribe** : un événement, plusieurs destinataires |
| Technologie | Kafka (un sujet, un groupe de consommateurs par service) ; ou un échange `fanout` RabbitMQ avec une file par service |
| Caractéristique déterminante | évolutivité : ajouter un quatrième service sans modifier le producteur ; découplage |
| Risque principal | doublons et désordre ; cohérence à terme entre les trois services |
| Parade | clé de partition = identifiant de commande (ordre par commande), consommateurs idempotents |
| A contester | une seule file partagée par les trois services : chaque message ne serait lu que par **un** d'entre eux |

### 6. Une banque partenaire signale un virement exécuté

| Rubrique | Référence |
|---|---|
| Modèle | asynchrone, rappel HTTP entre organisations |
| Technologie | **webhook** : la banque appelle une URL de votre système |
| Caractéristique déterminante | interopérabilité entre organisations (HTTP suffit, pas de broker partagé) ; sécurité |
| Risque principal | faux appels (usurpation), doublons dus aux relances de la banque, indisponibilité de votre point d'entrée |
| Parade | signature HMAC vérifiée, horodatage, identifiant d'événement pour dédupliquer, réponse 2xx rapide puis traitement asynchrone |
| A contester | interroger la banque toutes les minutes : latence et charge, quand le partenaire sait prévenir |

### 7. Intégrer le progiciel comptable et le nouveau CRM

| Rubrique | Référence |
|---|---|
| Modèle | **intégration d'applications d'entreprise** : deux applications autonomes, non conçues ensemble |
| Technologie | selon ce que permettent les progiciels : messagerie avec adaptateurs et traducteurs, appels d'API, à défaut transfert de fichiers |
| Caractéristique déterminante | interopérabilité ; évolutivité (chaque progiciel évolue à son rythme) |
| Risque principal | modèles de données hétérogènes ; couplage fort si l'on partage la base de données |
| Parade | format pivot (modèle canonique), couche anticorruption, traducteur par application |
| A contester | écrire directement dans les tables de l'autre progiciel : couplage maximal au schéma |

Situation charnière : elle prépare la partie 1.6 qui suit immédiatement l'atelier.

### 8. Un calcul de prix appelle un service de taux de change à chaque requête

| Rubrique | Référence |
|---|---|
| Modèle | synchrone : le prix ne peut pas être calculé sans le taux |
| Technologie | REST ou gRPC (appel interne fréquent) ; mieux : **cache** des taux, rafraîchi périodiquement |
| Caractéristique déterminante | performance (latence ajoutée à chaque requête) ; disponibilité |
| Risque principal | **propagation des pannes** : si le service de taux tombe, le calcul de prix tombe aussi |
| Parade | délai maximal, repli sur le dernier taux connu, disjoncteur |
| A contester | une file de messages pour obtenir le taux : l'appelant attend la réponse |

Chiffre à faire calculer : deux services disponibles chacun à 99,9 % donnent une chaîne disponible à 99,9 % x 99,9 % = 99,8 %. L'indisponibilité passe de 0,1 % à environ 0,2 % : de 8,8 h à 17,5 h par an (sur 8 760 h). Ce calcul suppose des pannes indépendantes.

## Synthèse à tirer au tableau

| Question métier | Si la réponse est oui | Situations |
|---|---|---|
| L'appelant a-t-il besoin du résultat pour continuer ? | synchrone | 1, 8 |
| Le traitement peut-il être différé ? | asynchrone, file | 2 |
| Plusieurs destinataires pour un même fait ? | publish/subscribe | 5 |
| Le serveur doit-il parler en premier ? | SSE, WebSocket, webhook | 4, 6 |
| Gros volume continu ? | flux, lots, back-pressure | 3 |
| Applications existantes et hétérogènes ? | intégration d'applications | 7 |

# C. Exercice RxJS

## Conduite

Exercice individuel de 15 minutes, en fin de jour 1. Les apprenants créent `essai-rx.ts` et l'exécutent avec `npx tsx essai-rx.ts`. Corrigez en projetant le code de référence (fin de cette partie), question par question, et en faisant **prédire** la sortie avant de l'exécuter. Si le temps manque, les questions 3 et 4 sont prioritaires : elles préparent le TP2 (`forkJoin`) et le TP5 (diffusion par `Subject`).

## Explications par question

**1. Carrés.** `interval(200)` émet 0, 1, 2... toutes les 200 ms sans jamais se terminer. `take(10)` garde les dix premières valeurs **puis complète** le flux et se désabonne de la source : c'est ce qui déclenche « fini » et arrête l'intervalle (environ 2 secondes au total). `map` est appliqué après `take` ou avant : le résultat est le même ici. Sans `take`, le programme ne s'arrête pas.

**2. Sommes.** `scan` émet l'accumulateur **à chaque valeur** : 3, 3 + 8 = 11, 11 + 1 = 12, 12 + 9 = 21, 21 + 4 = 25, 25 + 7 = 32. `reduce` applique la même fonction mais n'émet que **la valeur finale**, 32, à la complétion de la source. Point à souligner : `reduce` sur un flux infini n'émet jamais.

**3. forkJoin et concat.** `forkJoin` s'abonne aux trois Observables **en même temps** et émet un tableau quand **tous** ont complété : la durée est celle du plus lent, 300 ms. Les résultats sont rangés dans l'ordre des arguments (A, B, C), pas dans l'ordre d'arrivée (B, C, A). `concat` s'abonne au suivant seulement quand le précédent a complété : la durée est la **somme**, 300 + 100 + 200 = 600 ms. Lien avec le TP2 : la synthèse d'une commande appelle trois services en parallèle avec `forkJoin` (environ 200 ms mesurées dans le corrigé du TP2, contre 560 ms en séquence).

**4. Subject et ReplaySubject.** Un `Subject` est **chaud** : il diffuse à ses abonnés présents, sans mémoire. O3, abonné après c, ne reçoit que d. `ReplaySubject(2)` conserve les **deux dernières** valeurs et les rejoue à tout nouvel abonné : O3 reçoit b et c dès son abonnement, puis d. Variante utile : `BehaviorSubject(valeurInitiale)` rejoue la dernière valeur seulement et en exige une au départ. Lien avec le TP5 : l'historique du salon de discussion repose sur ce mécanisme.

**5. Nettoyage.** La fonction renvoyée par le constructeur d'un Observable est la **fonction de nettoyage** (teardown). `take(1)` reçoit 1, le transmet, complète puis se désabonne de la source : le nettoyage s'exécute, et la valeur 2 n'est jamais transmise. C'est le mécanisme d'annulation exploité ensuite : fermer une connexion, arrêter un minuteur, annuler un appel gRPC.

## Erreurs fréquentes

| Symptôme | Cause | Remarque à faire |
|---|---|---|
| le programme ne s'arrête jamais (question 1) | `take` oublié | `interval` ne complète jamais |
| `forkJoin` n'émet rien | un des Observables ne complète pas (par exemple `interval` au lieu de `timer`) | `forkJoin` attend la complétion de **tous** |
| `forkJoin` affiche B, C, A | confusion avec `merge` | `merge` émet dans l'ordre d'arrivée, `forkJoin` dans l'ordre des arguments |
| `concat` dure 300 ms | les appels ont été lancés avant (Promises) puis convertis | une Promise démarre à sa création, un Observable froid à l'abonnement |
| O3 reçoit tout avec `Subject` | abonnement placé avant les `next` | relire l'ordre des instructions |
| « nettoyage » n'apparaît pas | aucune fonction renvoyée par le constructeur, ou `complete()` jamais appelé et pas de `take` | sans désabonnement, pas de nettoyage |

## Code de référence

Fichier `ref/exercices/essai-rx.ts` (dans l'archive formateur). Exécution : `npx tsx exercices/essai-rx.ts` depuis le dossier `code-reference/`.

<<< ref/exercices/essai-rx.ts

## Sortie obtenue

Sortie complète de la première exécution :

```text
--- 1. carrés
0
1
4
9
16
25
36
49
64
81
fini
--- 2. sommes
scan  : 3, 11, 12, 21, 25, 32
reduce: 32
--- 3. forkJoin et concat
forkJoin A,B,C 301 ms
concat   A,B,C 603 ms
--- 4. Subject
O1 a,b,c,d
O2 a,b,c,d
O3 d
--- 4. ReplaySubject(2)
O1 a,b,c,d
O2 a,b,c,d
O3 b,c,d
--- 5. nettoyage
valeur 1
nettoyage
```

Mesure des durées de la question 3 sur 3 exécutions : `forkJoin` 301, 301 et 302 ms ; `concat` 603, 605 et 604 ms. Les valeurs exactes varient de quelques millisecondes d'une machine à l'autre.

# D. Echauffement gRPC (étape 1 du TP4)

## Conduite

Echauffement individuel de 15 minutes en fin de matinée du jour 2, prolongé de 15 minutes au début du TP4. Objectif : écrire un premier appel **unary** et manipuler les **statuts** gRPC avant l'étape bidirectionnelle de l'après-midi. Le corrigé complet du TP4 contient le reste du service.

## Code de référence

Serveur, `ref/tp4-grpc/src/serveur.ts`, méthode `EnregistrerCapteur` :

```ts
EnregistrerCapteur(call: grpc.ServerUnaryCall<Capteur, Accuse>, callback: grpc.sendUnaryData<Accuse>) {
  const c = call.request;
  if (!c.id || !(c.seuil > 0)) {
    return callback({ code: grpc.status.INVALID_ARGUMENT, details: 'id obligatoire et seuil strictement positif' });
  }
  if (capteurs.has(c.id)) return callback({ code: grpc.status.ALREADY_EXISTS, details: `capteur ${c.id} déjà enregistré` });
  capteurs.set(c.id, c);
  callback(null, { accepte: true, message: `capteur ${c.id} enregistré (seuil ${c.seuil})` });
},
```

Client, `ref/tp4-grpc/src/client.ts` :

```ts
/** Appel unary transformé en Promise, avec une échéance (deadline) de 2 s. */
export function enregistrer(client: any, c: Capteur): Promise<Accuse> {
  return new Promise((res, rej) =>
    client.EnregistrerCapteur(c, { deadline: Date.now() + 2000 }, (err: grpc.ServiceError | null, r: Accuse) => (err ? rej(err) : res(r))));
}
```

## Résultats obtenus

Appels successifs sur le serveur de référence, puis sur un serveur de test qui ne répond jamais :

| Appel | Résultat obtenu |
|---|---|
| `{ id: 'T1', type: 'temperature', seuil: 30 }` | `accepte: true`, « capteur T1 enregistré (seuil 30) » |
| le même une seconde fois | statut **6 ALREADY_EXISTS**, « capteur T1 déjà enregistré » |
| `id` vide | statut **3 INVALID_ARGUMENT** |
| `seuil: 0` | statut **3 INVALID_ARGUMENT** |
| serveur qui accepte l'appel sans jamais répondre | statut **4 DEADLINE_EXCEEDED** après 2 016 ms |
| serveur arrêté (port fermé) | statut **14 UNAVAILABLE** en 46 ms (mesure du corrigé TP4) |

## Points à faire ressortir

- **`!(c.seuil > 0)`** et non `c.seuil <= 0` : Protobuf 3 donne la valeur par défaut 0 à un champ absent, et la négation attrape aussi `NaN`. Un seuil absent est donc refusé.
- **Statut et non exception** : côté serveur unary, l'erreur se transmet par `callback({ code, details })` ; lever une exception produit un statut 2 UNKNOWN avec le message « Unknown error » (vérifié), inexploitable par le client.
- **L'échéance est une date absolue** (`Date.now() + 2000`), propagée au serveur ; sans elle, un client peut attendre indéfiniment un serveur bloqué.
- **Relancer après 4 ou 14 ?** La documentation gRPC présente 14 UNAVAILABLE comme une indisponibilité probablement transitoire, à relancer avec une attente, tout en précisant qu'une relance n'est pas toujours sûre pour une opération non idempotente. 4 DEADLINE_EXCEEDED ne dit pas si le serveur a traité l'appel. Dans les deux cas, la question à poser est l'idempotence : `EnregistrerCapteur` ne l'est pas, une relance peut renvoyer 6 ALREADY_EXISTS si le premier appel avait abouti.

## Erreurs fréquentes

| Symptôme | Cause |
|---|---|
| un champ arrive toujours à sa valeur par défaut (0, chaîne vide) | nom de champ erroné : avec `keepCase: false` (fichier `contrat.ts`), `capteur_id` devient `capteurId` ; un champ inconnu est ignoré et `defaults: true` le remplace par sa valeur par défaut |
| statut 12 UNIMPLEMENTED | nom de méthode mal orthographié dans l'objet d'implémentation (vérifié : « The server does not implement the method EnregistrerCapteur ») |
| statut 2 UNKNOWN, « Unknown error » | `throw` dans le gestionnaire au lieu de `callback({ code, details })` (vérifié) |
| la Promise ne se résout jamais | `callback` oublié dans une branche |

# E. Tableau de décision et retour sur l'atelier (jour 3)

## Conduite

En fin de jour 3, construisez le tableau de décision **avec le groupe** avant de projeter la diapositive 34 : posez chaque besoin, faites proposer la technologie et l'argument. Reprenez ensuite la grille de l'atelier du jour 1 et demandez ce qui a changé.

## Tableau attendu

Il reprend la partie 11 du cours :

| Besoin | Modèle | Technologie | Argument attendu |
|---|---|---|---|
| lire ou modifier une ressource, API publique ou mobile | synchrone bloquant | REST sur HTTP | interopérabilité, cache, outillage |
| réponse volumineuse produite progressivement | synchrone non bloquant | REST réactif (NDJSON), flux serveur gRPC | premiers éléments tôt, mémoire bornée |
| appels internes fréquents, faible latence, contrat strict | synchrone | gRPC unary | contrat Protobuf, HTTP/2, binaire compact |
| flux continu dans les deux sens entre services | non bloquant, bidirectionnel | gRPC bidirectionnel | une connexion, contrôle de flux |
| pousser des mises à jour vers un navigateur | non bloquant, serveur vers client | SSE | simple, reconnexion automatique |
| dialogue temps réel avec un navigateur | full-duplex | WebSocket | les deux parties émettent à tout moment |
| être prévenu par un partenaire externe | asynchrone, rappel | webhook | HTTP entre organisations, signature |
| distribuer des tâches entre travailleurs, relances, priorité | asynchrone, point à point | RabbitMQ (files) | acquittement, DLQ, prefetch |
| annoncer des événements à plusieurs services, historique, gros volume | asynchrone, publish/subscribe | Kafka | journal conservé, relecture, partitions |
| intégrer des applications hétérogènes existantes | selon le cas, souvent messagerie | broker, adaptateurs, traducteurs | découplage des modèles de données |

## Retour sur l'atelier : ce que les trois jours permettent d'ajouter

| Situation | Réponse probable au jour 1 | Précision attendue au jour 3 |
|---|---|---|
| 1 détail de commande | REST | `ETag` et 304 ; erreurs au format RFC 9457 ; liens HAL |
| 2 courriel après paiement | « une file » | file durable, acquittement manuel après envoi, relance temporisée, DLQ, déduplication : livraison au moins une fois |
| 3 capteurs | « quelque chose de rapide » | flux gRPC client (`EnvoyerLot`) ou bidirectionnel (TP4), ou MQTT puis Kafka partitionné par capteur |
| 4 livreurs | WebSocket | SSE suffit en lecture seule ; WebSocket seulement si le navigateur émet |
| 5 trois services | « un événement » | Kafka : un groupe de consommateurs par service, clé = identifiant de commande, consommateurs idempotents (TP7) |
| 6 banque | « une API » | webhook signé, réponse rapide, traitement asynchrone, déduplication |
| 7 progiciels | flou | styles d'intégration, modèle canonique, couche anticorruption |
| 8 taux de change | REST | gRPC ou REST avec échéance, repli et cache ; calcul de disponibilité en chaîne |

Question de clôture proposée : « Pour la situation 2, que se passe-t-il si le service de courriel plante **après** l'envoi mais **avant** l'acquittement ? » Réponse : le message est livré de nouveau et le courriel part deux fois ; seule la déduplication par identifiant de message l'évite (cours, partie 10).

# Annexe : questions des TP

Les questions de fin de TP (section « Questions » de chaque fiche, réponses rendues dans `REPONSES.md`) sont corrigées dans le corrigé du TP correspondant, rubrique « Réponses aux questions » : Corrigé TP1 à Corrigé TP7, dossier `documents-formateur/` de l'archive formateur.
