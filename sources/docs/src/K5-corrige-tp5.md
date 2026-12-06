---
titre: Corrigé TP5 - Chat WebSocket réactif
sous_titre: Solution de référence testée, réponses aux questions, erreurs fréquentes
entete: Corrigé TP5
public: formateur
sommaire: non
meta: Document formateur - ne pas distribuer
---

# Résultat de la solution de référence

`npx tsx tp5-websocket/verifier.ts` : **9 contrôles sur 9** (dont le battement de coeur avec un intervalle de 300 ms et un client créé avec `autoPong: false`, et l'extension SSE). Le client HTML fourni n'a pas pu être testé dans un navigateur pendant la préparation (le navigateur disponible ne pouvait pas joindre le serveur local) : faites un essai la veille.

# Points clés de la solution

- **Un salon = un `ReplaySubject(20)`** pour les messages (historique gratuit pour les arrivants) + un `Subject` pour la présence + un `Set` de pseudos.
- Chaque connexion garde un **état** : salon courant, pseudo, abonnement. Quitter ou fermer : `unsubscribe()`, retrait du pseudo, diffusion du départ. Sans `unsubscribe`, une connexion fermée reste abonnée : fuite mémoire et tentatives d'envoi sur une connexion fermée (d'où le test `readyState === OPEN`).
- Le nouvel arrivant ne reçoit pas sa propre arrivée : filtre sur le pseudo dans le flux de présence. L'ordre « bienvenue, puis historique, puis présence aux autres » est imposé par l'ordre des instructions.
- **Battement de coeur** : `WeakMap` connexion vers « a répondu » ; à chaque tour, une connexion qui n'a pas répondu est coupée par `terminate()`, les autres reçoivent un `ping`.
- **Client RxJS** : `webSocket()` ; `retry({ count: 5, delay: (_e, n) => timer(500 * 2 ** n) })` ; envoi par `next()`.
- **SSE** : le même serveur HTTP ; `ReplaySubject` du salon ; fermeture de la requête : `unsubscribe()`.

# Code de référence

<<< ref/tp5-websocket/src/serveur.ts

<<< ref/tp5-websocket/src/client.ts

# Réponses aux questions

1. Toutes les connexions sont coupées (code 1006 côté client) ; les salons, présences et historiques en mémoire sont **perdus**. Le client doit se reconnecter avec attente croissante et rejoindre à nouveau son salon ; il perd les messages émis pendant la coupure et l'historique, sauf à les persister (base, Redis, Kafka) et à les rejouer depuis un identifiant.
2. Deux membres d'un même salon peuvent être connectés à deux instances : les messages ne traversent pas les instances, les présences sont fausses, les pseudos ne sont plus uniques. Solution : un **canal publish/subscribe partagé** entre instances (Redis Pub/Sub, NATS, Kafka) pour les messages et la présence, un stockage partagé de l'historique, et une **affinité de session** au répartiteur (ou un répartiteur qui gère WebSocket).
3. **WebSocket** : bidirectionnel ; reconnexion et reprise à coder ; certains proxys d'entreprise coupent les connexions longues ou ne gèrent pas `Upgrade`. **SSE** : serveur vers client seulement (l'envoi d'un message passerait par un `POST`) ; reconnexion automatique et reprise par `Last-Event-ID` ; HTTP ordinaire, bien toléré par les proxys ; limite de 6 connexions par domaine en HTTP/1.1.
4. Une coupure **brutale** (câble, Wi-Fi, mise en veille, NAT qui oublie la connexion) n'envoie aucun paquet : la connexion TCP paraît ouverte pendant longtemps (le keepalive TCP du système n'intervient par défaut qu'après des heures). Le ping applicatif détecte la panne en quelques secondes et libère les ressources.
5. Par exemple : `wss://` ; vérification de l'en-tête `Origin` ; authentification à la poignée de main (jeton) ; taille maximale des messages (`maxPayload` de `ws`) ; limitation de débit par connexion ; échappement du texte affiché côté client ; nombre maximal de connexions par utilisateur.

# Erreurs fréquentes

| Symptôme | Cause |
|---|---|
| l'arrivant ne voit pas l'historique | `Subject` au lieu de `ReplaySubject` |
| messages en double après avoir changé de salon | ancien abonnement non résilié |
| départ jamais diffusé | événement `close` non traité |
| exception à l'envoi | envoi sur une connexion déjà fermée |
| client muet jamais coupé | marqueur de réponse non remis à zéro avant le ping |
| reconnexion infinie et immédiate | `retry()` sans limite ni attente |

# Grille d'observation formative (non notée)

| Critère | Acquis | En cours | Non acquis |
|---|---|---|---|
| Protocole respecté, erreurs sans fermeture de la connexion | | | |
| Diffusion par salon avec Subjects, historique de 20 | | | |
| Gestion de l'état et des abonnements à la fermeture | | | |
| Battement de coeur fonctionnel | | | |
| Client RxJS avec reconnexion bornée | | | |
| Analyse du passage à l'échelle | | | |
| `USAGE-IA.md` | | | |
