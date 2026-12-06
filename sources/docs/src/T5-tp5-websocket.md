---
titre: TP5 - Chat WebSocket réactif
sous_titre: Connexion avec état, diffusion par salon, battement de coeur, client RxJS, extension SSE
entete: TP5 - Chat WebSocket
public: apprenant
sommaire: non
meta: Jour 2 après-midi - durée 1 h 00 - individuel ou binôme
---

# Objectifs

- Implémenter un serveur **WebSocket** qui gère des connexions **avec état** (salon, pseudo).
- Diffuser les messages par salon avec des **Subjects** RxJS.
- Détecter les connexions mortes par un **battement de coeur**.
- Ecrire un client **réactif** avec `rxjs/webSocket`.
- En extension : exposer le même salon en **SSE** et comparer.

Notions mobilisées : cours jour 1 partie 3.3 (Subject, ReplaySubject) ; cours jour 2 partie 6.

# Le protocole du chat

Le fichier `tp5-websocket/src/protocole.ts` définit les messages, tous des objets JSON avec un champ `type`.

| Sens | `type` | Champs | Effet attendu |
|---|---|---|---|
| client vers serveur | `rejoindre` | `pseudo`, `salon` | entrer dans un salon (en quittant le précédent) |
| client vers serveur | `message` | `texte` | publier dans le salon courant |
| client vers serveur | `quitter` | | quitter le salon courant |
| serveur vers client | `bienvenue` | `salon`, `presents` | réponse à `rejoindre` |
| serveur vers client | `message` | `salon`, `pseudo`, `texte`, `horodatage` | un message du salon |
| serveur vers client | `presence` | `salon`, `evenement` (`arrivee` ou `depart`), `pseudo`, `presents` | quelqu'un arrive ou part |
| serveur vers client | `erreur` | `code`, `message` | requête refusée |

Codes d'erreur : `JSON_INVALIDE`, `PAS_DANS_UN_SALON`, `PSEUDO_PRIS`, `TEXTE_TROP_LONG` (plus de 500 caractères), `TYPE_INCONNU`.

# Fichiers fournis

```text
tp5-websocket/src/protocole.ts   types du protocole, LONGUEUR_MAX_TEXTE, TAILLE_HISTORIQUE (20)
tp5-websocket/src/serveur.ts     squelette : creerServeurChat(intervallePingMs)
tp5-websocket/src/client.ts      squelette ; formater() fourni
tp5-websocket/client.html        client de test : ouvrir le fichier dans un navigateur
```

Démarrage : `$ npx tsx tp5-websocket/src/serveur.ts` (port 8080). Ouvrez `client.html` dans **deux** onglets, avec deux pseudos, pour tester.

# Travail demandé

## Partie A - Serveur (35 min)

1. **Rejoindre** : le client reçoit `bienvenue` avec la liste des présents (lui compris). Les **autres** membres du salon reçoivent `presence` / `arrivee` ; le nouvel arrivant ne reçoit pas sa propre arrivée. Un pseudo déjà présent dans le salon est refusé (`PSEUDO_PRIS`).
2. **Historique** : juste après `bienvenue`, le nouvel arrivant reçoit les **20 derniers** messages du salon, dans l'ordre, puis les messages en direct. Utilisez le Subject adapté.
3. **Message** : diffusé à tous les membres du salon, **émetteur compris**, avec l'horodatage du serveur. Les salons sont isolés.
4. **Quitter et fermer** : quitter le salon, ou fermer la connexion, diffuse `presence` / `depart` aux membres restants et libère les abonnements.
5. **Erreurs** : chaque cas d'erreur du protocole renvoie le message `erreur` correspondant, sans fermer la connexion.
6. **Battement de coeur** : toutes les `intervallePingMs` millisecondes, le serveur envoie un `ping` à chaque connexion ; une connexion qui n'a pas répondu au ping précédent est coupée.

## Partie B - Client réactif en ligne de commande (15 min)

`$ npx tsx tp5-websocket/src/client.ts <pseudo> <salon>` :

- se connecte avec `webSocket` de `rxjs/webSocket` et rejoint le salon ;
- affiche chaque message reçu avec `formater()` ;
- envoie chaque ligne tapée au clavier comme `message` ; la ligne `/quitter` quitte et ferme ;
- en cas de coupure, tente de se reconnecter au plus 5 fois avec une attente croissante.

## Partie C - Extension SSE (10 min ou plus)

`GET /salons/:nom/flux`, servi par le même serveur HTTP, renvoie les messages du salon en **Server-Sent Events** (`text/event-stream`) : l'historique puis le direct, un événement `message` par message, avec un `id` croissant. Testez avec `curl -N` puis avec `EventSource` dans la console d'un navigateur.

# Critères de réussite

| N° | Observation | Résultat attendu |
|---|---|---|
| 1 | alice puis bruno rejoignent `general` | bruno reçoit `bienvenue` avec `presents` = alice, bruno ; alice reçoit l'arrivée de bruno ; bruno ne reçoit pas sa propre arrivée |
| 2 | alice écrit « bonjour » | alice et bruno reçoivent le message, avec `pseudo` = alice |
| 3 | chloe dans le salon `autre` écrit | rien n'arrive dans `general` |
| 4 | un client envoie du texte non JSON, un `message` avant `rejoindre`, le pseudo `alice` dans `general`, puis un texte de 501 caractères | 4 erreurs, dans l'ordre : `JSON_INVALIDE`, `PAS_DANS_UN_SALON`, `PSEUDO_PRIS`, `TEXTE_TROP_LONG` ; la connexion reste ouverte |
| 5 | 25 messages publiés, puis emma rejoint | emma reçoit 20 messages, du 6e au 25e |
| 6 | bruno ferme son onglet | alice reçoit le départ de bruno |
| 7 | serveur créé avec un intervalle de 300 ms, client qui ne répond pas aux ping | connexion coupée en moins de 1,5 s |
| 8 | client en ligne de commande | échange de messages avec un onglet du navigateur |
| 9 | `curl -N http://localhost:8080/salons/general/flux` | en-tête `text/event-stream`, lignes `event: message` et `data: {...}` |

Pour le critère 7, la bibliothèque `ws` permet de créer un client qui ne répond pas automatiquement aux ping : option `autoPong: false` du constructeur `WebSocket` de `ws`.

# Livrables

Dans `tp5-websocket/` : le code ; `REPONSES.md` ; `USAGE-IA.md`.

# Questions (REPONSES.md)

1. Que deviennent les membres connectés si le serveur redémarre ? Que doit faire le client, et que perd-il ?
2. Le chat doit tourner sur 3 instances derrière un répartiteur de charge. Qu'est-ce qui ne fonctionne plus, et quelle architecture proposez-vous ?
3. Comparez WebSocket et SSE pour ce chat : sens des échanges, reconnexion, reprise après coupure, compatibilité avec les proxys.
4. Pourquoi le battement de coeur est-il nécessaire alors que TCP détecte les connexions fermées ?
5. Citez trois contrôles de sécurité à ajouter avant une mise en production.
