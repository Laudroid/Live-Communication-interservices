---
titre: Cours - Jour 1
sous_titre: Modèles de communication interservices, REST et HTTP, programmation réactive
entete: Cours jour 1 - Modèles, REST, programmation réactive
public: apprenant
meta: Mastère 1 - 12 apprenants - Jour 1 sur 3 - 8h30-12h00 et 13h00-16h30
---

# Avant de commencer

## Objectifs du cours sur trois jours

A la fin des trois jours, vous serez capable de :

- **décider** du modèle et de la technologie adaptés pour faire communiquer deux services applicatifs distants, en justifiant ce choix par des caractéristiques architecturales (performance, fiabilité, interopérabilité, sécurité, évolutivité) ;
- **différencier** les modèles de communication (synchrone bloquant, synchrone non bloquant, asynchrone) et identifier les forces et faiblesses de chacun ;
- **mettre en oeuvre** les piles technologiques correspondantes : REST sur HTTP (bloquant et réactif), gRPC, WebSocket, systèmes de messages (RabbitMQ et Kafka) ;
- **distinguer** la communication au sein d'une application distribuée de l'intégration d'applications d'entreprise.

## Organisation

| Jour | Matin (8h30-12h00) | Après-midi (13h00-16h30) |
|---|---|---|
| 1 | Modèles de communication, REST et HTTP | TP1 API REST niveau 3, programmation réactive |
| 2 | TP2 API réactive, TP3 versions d'API, gRPC | TP4 gRPC bidirectionnel, WebSocket, TP5 chat |
| 3 | Systèmes de messages, RabbitMQ, TP6 | Kafka, TP7, garanties de livraison, synthèse |

Les travaux pratiques sont indépendants : chacun part d'un squelette fourni. Les TP1, TP2 et TP3 portent sur la même API de commandes, ce qui permet de comparer les approches. Chaque TP se termine par un livrable `USAGE-IA.md` décrit dans les fiches.

## Conventions techniques

- Langage : **TypeScript**, exécuté directement par **tsx** (aucune étape de compilation à lancer). Commande type : `npx tsx tp1-rest/src/serveur.ts`.
- Environnement : **Node.js 22 ou plus récent** (versions LTS conseillées : 24 ou 26), **Docker** et **Docker Compose v2** pour les brokers du jour 3.
- Les montants sont exprimés en **centimes d'euro** (nombres entiers), pour éviter les erreurs d'arrondi des nombres à virgule flottante.
- Dans ce document, un bloc de code précédé de `$` est une commande à taper dans un terminal.

::: encadre
**Comment lire ce support.** Chaque notion est définie avant d'être utilisée. Les termes techniques sont repris dans le lexique distribué à part. Les exemples de code de ce support utilisent des domaines différents de ceux des TP (bibliothèque, météo, notifications) : ils montrent la syntaxe, pas la solution des exercices.
:::

# Partie 1 - La communication interservices {: .saut}

## 1.1 Communication locale et communication interservices

Un **service applicatif** est un programme autonome qui rend un service à d'autres programmes au travers d'une interface : une API de paiement, un moteur de recommandation, un service d'envoi de courriels. Il s'exécute dans son propre **processus** (un programme en cours d'exécution, avec sa mémoire propre), souvent sur une autre machine.

Une **communication locale** est un appel de fonction à l'intérieur d'un même processus. L'appelant et l'appelé partagent la mémoire : les arguments sont passés par référence ou par copie, l'appel réussit ou lève une exception, et sa durée se compte en nanosecondes.

Une **communication interservices** traverse une frontière de processus, et presque toujours un réseau. Les données doivent être **sérialisées** (transformées en une suite d'octets : JSON, XML, Protobuf), transmises, puis **désérialisées** par le destinataire. Cela change profondément la nature de l'appel :

| Aspect | Appel local | Appel interservices |
|---|---|---|
| Durée | nanosecondes | dixièmes de milliseconde à secondes |
| Echec | exception, immédiate | délai dépassé, perte, réponse partielle, issue inconnue |
| Données | objets en mémoire partagée | octets sérialisés selon un format convenu |
| Version | appelant et appelé compilés ensemble | déployés séparément, versions différentes possibles |
| Sécurité | même espace de confiance | authentification, chiffrement, autorisations |
| Observation | pile d'appels unique | traces réparties entre plusieurs processus |

Un ordre de grandeur mesuré sur le poste de préparation de ce cours (Node.js 24, Linux, script `outils/mesure-latence.ts` fourni) : un appel de fonction simple dure de 1,5 à 2 nanosecondes ; une requête HTTP vers un serveur sur la même machine (adresse 127.0.0.1, sans réseau physique) dure 0,18 à 0,23 milliseconde en médiane sur 2 000 requêtes, et jusqu'à plusieurs millisecondes pour les 1 % les plus lentes. Le rapport est d'environ 100 000, **sans** compter le réseau réel. Ces valeurs dépendent de la machine : relancez le script sur la vôtre.

### Les illusions du réseau

Peter Deutsch et James Gosling (Sun Microsystems, années 1990) ont recensé huit hypothèses fausses que l'on fait spontanément en concevant un système distribué. Elles restent la meilleure grille de lecture des choix de ce cours :

1. le réseau est fiable ;
2. la latence est nulle ;
3. la bande passante est infinie ;
4. le réseau est sûr ;
5. la topologie ne change pas ;
6. il y a un seul administrateur ;
7. le coût de transport est nul ;
8. le réseau est homogène.

Chaque modèle de communication étudié est une réponse différente à ces illusions : délais maximaux et relances (illusions 1 et 2), flux et back-pressure (3), chiffrement TLS et authentification (4), découverte de services et broker intermédiaire (5), contrats d'interface versionnés (6 et 8).

## 1.2 Pourquoi le design de la communication est une décision d'architecture

La manière dont deux services communiquent fixe des propriétés du système entier, difficiles à changer ensuite. On parle de **caractéristiques architecturales** (ou exigences non fonctionnelles) : ce que le système doit être, par opposition à ce qu'il doit faire.

Le premier effet est le **couplage**, c'est-à-dire le degré de dépendance entre deux services. On en distingue trois formes :

- **couplage temporel** : l'appelant a besoin que l'appelé soit disponible au même moment. Un appel HTTP crée un couplage temporel fort ; un message déposé dans une file le supprime, car le destinataire le lira plus tard ;
- **couplage de localisation** : l'appelant doit connaître l'adresse de l'appelé. Un broker de messages (intermédiaire qui reçoit et redistribue les messages) supprime ce couplage : chacun ne connaît que le broker ;
- **couplage de format** (ou de contrat) : les deux parties doivent s'accorder sur la structure des données. Il existe dans tous les modèles ; on le gère par des contrats explicites (OpenAPI, fichiers `.proto`, schémas de messages) et par une politique de versions.

Le second effet porte sur la **défaillance**. Dans une chaîne d'appels synchrones A vers B vers C, la disponibilité de A est au mieux le produit des disponibilités : si B et C sont chacun disponibles 99,9 % du temps, A ne peut pas dépasser 99,9 % x 99,9 % = 99,8 %, soit environ 17,5 heures d'indisponibilité par an au lieu de 8,8 heures. Une communication asynchrone casse cette multiplication.

::: encadre
**A retenir.** Le choix d'un modèle de communication n'est pas un choix de bibliothèque. Il engage le couplage, la tenue aux pannes, les performances et la capacité à faire évoluer les services indépendamment.
:::

## 1.3 Catégoriser les modèles de communication

On classe les modèles selon ce que fait l'appelant pendant que l'appelé travaille.

### Synchrone bloquant

L'appelant envoie une requête et **attend** la réponse complète avant de continuer. C'est le modèle requête-réponse classique : HTTP REST, SOAP, gRPC en mode unary utilisé de façon séquentielle.

```seq Synchrone bloquant : l'appelant attend la réponse complète
participants: Service A, Service B
Service A -> Service B: requête
note Service A: attend, ne traite rien d'autre
Service B --> Service A: réponse complète
note Service A: reprend son traitement
```

### Synchrone non bloquant

L'appelant envoie la requête puis **continue** d'autres travaux ; il est notifié quand la réponse (ou chaque élément d'une réponse en flux) arrive. Il reste un échange requête-réponse : l'appelant attend bien un résultat de l'appelé, mais ne monopolise aucune ressource pendant l'attente. Exemples : client HTTP réactif, flux gRPC, WebSocket.

```seq Synchrone non bloquant : la réponse est traitée quand elle arrive
participants: Service A, Service B
Service A -> Service B: requête
note Service A: continue d'autres traitements
Service B --> Service A: élément 1 du flux
Service B --> Service A: élément 2 du flux
Service B --> Service A: fin du flux
```

### Asynchrone

L'émetteur dépose un **message** et n'attend aucune réponse immédiate. Le message est conservé par un intermédiaire et traité plus tard par un ou plusieurs destinataires. L'émetteur peut même ignorer qui le traitera. Exemples : file RabbitMQ, sujet Kafka, webhook.

```seq Asynchrone : un intermédiaire découple l'émetteur du destinataire
participants: Emetteur, Broker, Destinataire
Emetteur ->> Broker: message
Broker --> Emetteur: accusé de dépôt
note Emetteur: continue, sans attendre le traitement
Broker ->> Destinataire: message (plus tard)
Destinataire --> Broker: acquittement
```

::: attention
**Bloquant et Node.js.** Node.js exécute le code JavaScript sur un seul fil d'exécution et réalise les entrées-sorties (réseau, disque) de manière non bloquante. Un serveur Node ne « bloque » donc jamais un fil en attendant une base de données. Dans ce cours, **bloquant** qualifie le point de vue du client : il attend la réponse complète avant de poursuivre (`await fetch(...)` puis `await rep.json()`). **Réactif** qualifie un traitement qui manipule la réponse comme un flux d'éléments, au fil de leur arrivée, avec la possibilité de ralentir le producteur (back-pressure, partie 3).
:::

### Classement des technologies étudiées

| Technologie | Modèle | Sens | Intermédiaire |
|---|---|---|---|
| REST sur HTTP | synchrone bloquant | requête-réponse | non (éventuellement un cache) |
| REST réactif (flux NDJSON) | synchrone non bloquant | requête, réponse en flux | non |
| gRPC unary | synchrone (bloquant ou non selon le client) | requête-réponse | non |
| gRPC streaming | synchrone non bloquant | flux serveur, client ou bidirectionnel | non |
| WebSocket | non bloquant, connexion permanente | bidirectionnel (full-duplex) | non |
| SSE (Server-Sent Events) | non bloquant | serveur vers client | non |
| Webhook | asynchrone (rappel HTTP) | serveur vers serveur | non |
| File de messages (RabbitMQ) | asynchrone | point à point | broker |
| Publish/subscribe (Kafka) | asynchrone | un vers plusieurs | broker |

## 1.4 Caractéristiques architecturales et modèles

Les caractéristiques suivantes reviennent à chaque modèle étudié. Définissons-les une fois :

- **Performance** : la **latence** (durée d'un échange) et le **débit** (nombre d'échanges ou volume par seconde).
- **Fiabilité** : capacité à ne pas perdre ni dupliquer d'information malgré les pannes. **Disponibilité** : proportion du temps pendant laquelle le service répond.
- **Scalabilité** (passage à l'échelle) : capacité à absorber plus de charge en ajoutant des instances.
- **Interopérabilité** : facilité avec laquelle des systèmes écrits dans des langages différents, par des équipes différentes, peuvent dialoguer.
- **Sécurité** : authentification, autorisation, confidentialité et intégrité des échanges.
- **Evolutivité** : capacité à faire évoluer un service sans casser ses consommateurs.
- **Observabilité** : capacité à comprendre ce qui se passe (journaux, métriques, traces).

| Caractéristique | Synchrone bloquant | Synchrone non bloquant | Asynchrone (broker) |
|---|---|---|---|
| Latence perçue | celle de toute la chaîne | premiers éléments dès leur production | dépôt immédiat, traitement différé |
| Tenue aux pannes | faible : panne propagée à l'appelant | faible à moyenne | forte : messages conservés |
| Couplage temporel | fort | fort | faible |
| Simplicité de mise en oeuvre | forte | moyenne | moyenne à faible (infrastructure en plus) |
| Cohérence immédiate | oui | oui | non : cohérence à terme |
| Observabilité | simple (une requête, une réponse) | moyenne | plus difficile (traitements découplés) |

La **cohérence à terme** (eventual consistency) signifie que tous les services finiront par voir le même état, mais pas forcément au même instant.

## 1.5 Cas d'usage : comment choisir

Le choix part toujours de la question métier : l'appelant a-t-il besoin du résultat pour continuer ? Combien de destinataires ? Quel volume ? Quel délai acceptable ? Que se passe-t-il si un message est perdu ou traité deux fois ?

Situations discutées en atelier (à préparer en binôme, quinze minutes) :

1. Une application mobile affiche le détail d'une commande.
2. Un site de vente doit envoyer un courriel de confirmation après chaque paiement.
3. Une flotte de 5 000 capteurs envoie une mesure de température par seconde à un service de supervision.
4. Un tableau de bord de suivi affiche en direct la position des livreurs.
5. Un service de facturation, un service d'analyse et un service de fidélité doivent tous réagir à chaque commande payée.
6. Une banque partenaire doit prévenir votre système quand un virement est exécuté.
7. Deux équipes doivent intégrer le progiciel comptable de l'entreprise avec le nouveau CRM.
8. Un service de calcul de prix appelle un service de taux de change à chaque requête.

Pour chaque situation, indiquez : le modèle, la technologie, la caractéristique architecturale déterminante, et le risque principal.

## 1.6 Intégration d'applications d'entreprise

### Définition et distinction

L'**intégration d'applications d'entreprise** (EAI, Enterprise Application Integration) consiste à faire coopérer des applications **autonomes**, souvent achetées ou héritées (progiciel de gestion intégré, CRM, logiciel de paie, applications de partenaires), qui n'ont pas été conçues ensemble. Chacune a son propre modèle de données, son cycle de version et son équipe.

La **communication au sein d'une application distribuée** relie des services conçus ensemble, par une même organisation, pour un même produit (par exemple les microservices d'un site de vente). Les contrats y sont négociés entre équipes proches et peuvent évoluer de façon coordonnée.

| Critère | Application distribuée | Intégration d'applications |
|---|---|---|
| Conception | commune, un même produit | séparée, applications existantes |
| Modèle de données | partagé ou proche | hétérogène, à traduire |
| Maîtrise du code | totale | partielle ou nulle (progiciels) |
| Rythme d'évolution | coordonné | indépendant |
| Préoccupation dominante | performance, découpage | traduction, routage, robustesse |

### Les quatre styles d'intégration

Gregor Hohpe et Bobby Woolf (Enterprise Integration Patterns, 2003) distinguent quatre styles :

1. **Transfert de fichiers** : une application produit un fichier (CSV, XML) qu'une autre lit périodiquement. Simple, mais en différé et fragile face aux formats.
2. **Base de données partagée** : les applications lisent et écrivent les mêmes tables. Cohérence immédiate, mais couplage maximal au schéma.
3. **Appel de procédure distante** : une application appelle une fonction d'une autre (SOAP, REST, gRPC). Synchrone et couplé temporellement.
4. **Messagerie** : les applications échangent des messages via un intermédiaire. Asynchrone, découplé, plus complexe à opérer.

### Motifs d'intégration courants

- **Adaptateur** (adapter) : composant qui expose une application existante selon un protocole commun.
- **Traducteur** (message translator) : convertit un message d'un format vers un autre.
- **Modèle canonique** (canonical data model) : format pivot commun ; chaque application ne traduit que vers ce format, ce qui réduit le nombre de traducteurs.
- **Routeur selon le contenu** (content-based router) : oriente un message vers un destinataire selon sa valeur.
- **Couche anticorruption** : traduction placée à la frontière d'un service pour que le modèle d'un système externe ne contamine pas le sien.

Ces fonctions sont historiquement regroupées dans un **ESB** (Enterprise Service Bus, bus de services d'entreprise) et, plus récemment, dans des plateformes d'intégration en ligne (iPaaS, Integration Platform as a Service). Le jour 3 reviendra sur ces notions avec les systèmes de messages.

# Partie 2 - Le modèle RESTful appliqué à HTTP {: .saut}

## 2.1 Rappels sur le protocole HTTP

**HTTP** (HyperText Transfer Protocol) est un protocole requête-réponse sans état : chaque requête contient toute l'information nécessaire à son traitement. Sa sémantique (méthodes, codes, en-têtes) est définie par la RFC 9110 ; le format des messages de HTTP/1.1 par la RFC 9112, HTTP/2 par la RFC 9113 et HTTP/3 par la RFC 9114.

### Structure d'un message

Une requête comprend une **ligne de requête** (méthode, cible, version), des **en-têtes** (paires nom-valeur), une ligne vide, puis un **corps** facultatif :

```http
POST /emprunts HTTP/1.1
Host: bibliotheque.example
Content-Type: application/json
Accept: application/json
Content-Length: 41

{"lecteur": "L042", "livre": "978-2-07"}
```

Une réponse comprend une **ligne de statut** (version, code, texte), des en-têtes, une ligne vide et un corps :

```http
HTTP/1.1 201 Created
Location: /emprunts/E1093
Content-Type: application/json

{"id": "E1093", "lecteur": "L042", "livre": "978-2-07", "retourAvant": "2026-12-24"}
```

Pour voir ces messages bruts depuis votre terminal : `$ curl -i http://localhost:3000/` (option `-i` : afficher les en-têtes de réponse) ou `$ curl -v ...` (détail complet de l'échange).

### Les méthodes

Une méthode est **sûre** si elle ne modifie pas l'état du serveur, et **idempotente** si l'exécuter plusieurs fois produit le même effet que l'exécuter une fois. L'idempotence est essentielle : une requête idempotente peut être relancée sans risque après une coupure réseau.

| Méthode | Usage | Sûre | Idempotente |
|---|---|---|---|
| GET | lire une représentation | oui | oui |
| HEAD | comme GET, sans le corps | oui | oui |
| OPTIONS | connaître les capacités (méthodes autorisées) | oui | oui |
| POST | créer une ressource subordonnée, déclencher un traitement | non | non |
| PUT | remplacer entièrement la ressource à cette URI | non | oui |
| PATCH | modifier partiellement | non | non (en général) |
| DELETE | supprimer | non | oui |

### Les codes de réponse

| Classe | Sens | Codes fréquents |
|---|---|---|
| 1xx | information | 101 Switching Protocols (passage à WebSocket) |
| 2xx | succès | 200 OK, 201 Created, 202 Accepted, 204 No Content |
| 3xx | redirection | 301, 304 Not Modified (cache valide) |
| 4xx | erreur du client | 400, 401, 403, 404, 405, 406, 409, 412, 415, 422, 429 |
| 5xx | erreur du serveur | 500, 502, 503 Service Unavailable, 504 Gateway Timeout |

### Les en-têtes utiles

| En-tête | Rôle |
|---|---|
| `Content-Type` | type du corps envoyé (`application/json`) |
| `Accept` | types de réponse acceptés par le client : base de la **négociation de contenu** |
| `Location` | URI de la ressource créée (avec 201) |
| `ETag` / `If-Match` / `If-None-Match` | version d'une représentation, requêtes conditionnelles (concurrence, cache) |
| `Cache-Control` | règles de mise en cache |
| `Vary` | en-têtes de requête qui ont influencé la réponse (pour les caches) |
| `Authorization` | jeton ou identifiants d'authentification |
| `Retry-After` | délai avant de réessayer (avec 429 ou 503) |

## 2.2 REST : un style d'architecture

**REST** (Representational State Transfer) a été défini par Roy Fielding dans sa thèse (2000). Ce n'est ni un protocole ni une norme, mais un ensemble de **contraintes** :

1. **client-serveur** : séparation de l'interface et du stockage ;
2. **sans état** : le serveur ne garde pas de contexte de session entre deux requêtes ;
3. **cache** : les réponses indiquent si elles peuvent être mises en cache ;
4. **interface uniforme** : identification des ressources par des URI, manipulation par des représentations, messages auto-descriptifs, et **hypermédia comme moteur de l'état de l'application** (HATEOAS) ;
5. **système en couches** : le client ne sait pas s'il parle au serveur final ou à un intermédiaire (cache, passerelle) ;
6. **code à la demande** (facultatif) : le serveur peut envoyer du code exécutable au client.

Une **ressource** est toute chose nommable (un livre, un emprunt, la liste des emprunts en retard). Une **représentation** est l'état de cette ressource à un instant, dans un format donné (JSON, XML, HTML).

## 2.3 Le modèle de maturité de Richardson

Leonard Richardson a proposé (2008, popularisé par Martin Fowler en 2010) quatre niveaux pour situer une API par rapport à REST :

| Niveau | Principe | Exemple sur une bibliothèque |
|---|---|---|
| 0 | un seul point d'entrée, HTTP comme simple tuyau | `POST /api` avec `{"action": "emprunter", ...}` |
| 1 | des **ressources** identifiées par des URI | `POST /livres/978-2-07/emprunter` |
| 2 | les **méthodes** et les **codes** HTTP selon leur sémantique | `POST /emprunts` puis `201 Created`, `GET /emprunts/E1093`, `404` |
| 3 | les **contrôles hypermédia** : la réponse indique les actions possibles | la réponse contient un lien `prolonger` seulement si l'emprunt est prolongeable |

Au niveau 2, le client connaît à l'avance toutes les URI et les règles métier (« un emprunt en retard ne peut pas être prolongé »). Au niveau 3, le serveur **annonce** dans chaque réponse les transitions permises : le client suit des liens au lieu de construire des URI, et les règles métier restent côté serveur.

## 2.4 HATEOAS et le format HAL

**HATEOAS** (Hypermedia As The Engine Of Application State) signifie que l'état de l'application, côté client, progresse en suivant les liens fournis par le serveur, comme un humain navigue sur un site web sans connaître ses URI.

Il faut un format pour exprimer ces liens. **HAL** (Hypertext Application Language, projet de norme draft-kelly-json-hal) en est un, simple et répandu : une représentation JSON contient un objet `_links` (les liens, indexés par leur **relation**) et éventuellement un objet `_embedded` (des ressources incluses).

```json
{
  "id": "E1093",
  "lecteur": "L042",
  "statut": "EN_COURS",
  "retourAvant": "2026-12-24",
  "_links": {
    "self":     { "href": "/emprunts/E1093" },
    "livre":    { "href": "/livres/978-2-07" },
    "prolonger": { "href": "/emprunts/E1093/prolongation", "method": "POST" },
    "rendre":    { "href": "/emprunts/E1093/retour", "method": "POST" }
  }
}
```

Le même emprunt, une fois rendu, n'offre plus que `self` et `livre` : l'absence du lien `prolonger` dit au client que l'action n'est plus possible. La propriété `method` n'appartient pas au cœur de HAL ; c'est une extension courante, que nous adopterons pour rendre l'action explicite.

Le nom de relation (`self`, `next`, `prev`, `first`, `last`, `collection`...) a un sens normalisé quand il figure au registre de l'IANA (RFC 8288, Web Linking). Les relations métier (`prolonger`, `rendre`) sont propres à l'API et doivent être documentées.

**Pagination.** Une collection volumineuse se découpe en pages ; les liens `first`, `prev`, `next`, `last` permettent de la parcourir sans calculer d'URI :

```json
{
  "_embedded": { "livres": [ { "isbn": "978-2-07", "_links": { "self": { "href": "/livres/978-2-07" } } } ] },
  "page": { "numero": 2, "taille": 20, "totalElements": 57, "totalPages": 3 },
  "_links": {
    "self":  { "href": "/livres?page=2&taille=20" },
    "first": { "href": "/livres?page=1&taille=20" },
    "prev":  { "href": "/livres?page=1&taille=20" },
    "next":  { "href": "/livres?page=3&taille=20" },
    "last":  { "href": "/livres?page=3&taille=20" }
  }
}
```

Une URI **gabarit** (URI template, RFC 6570) comme `/livres{?page,taille}` signale au client les paramètres qu'il peut fournir ; HAL l'indique par `"templated": true`.

## 2.5 Gestion des erreurs et codes de réponse

Une API doit répondre aux erreurs de façon **prévisible** : le bon code de statut, et un corps lisible par une machine. La RFC 9457 (Problem Details for HTTP APIs, 2023) normalise ce corps, avec le type de contenu `application/problem+json` :

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "prolongation impossible : emprunt déjà prolongé une fois",
  "instance": "/emprunts/E1093/prolongation"
}
```

| Champ | Contenu |
|---|---|
| `type` | URI identifiant le type de problème ; `about:blank` si le code HTTP suffit |
| `title` | résumé court, identique pour tous les problèmes de ce type |
| `status` | code HTTP, répété pour les clients qui ne voient que le corps |
| `detail` | explication propre à cette occurrence |
| `instance` | URI de l'occurrence (souvent la requête concernée) |

Des champs supplémentaires sont permis (par exemple la liste des actions possibles).

Choisir le bon code :

| Situation | Code |
|---|---|
| corps mal formé ou paramètre invalide | 400 Bad Request |
| authentification absente ou invalide | 401 Unauthorized |
| authentifié mais non autorisé | 403 Forbidden |
| ressource inexistante | 404 Not Found |
| méthode non permise sur cette ressource | 405 Method Not Allowed (avec l'en-tête `Allow`) |
| aucun format de réponse acceptable selon `Accept` | 406 Not Acceptable |
| action incompatible avec l'état actuel de la ressource | 409 Conflict |
| condition `If-Match` non satisfaite (modification concurrente) | 412 Precondition Failed |
| type de corps (`Content-Type`) non pris en charge | 415 Unsupported Media Type |
| corps bien formé mais règle métier non respectée | 422 Unprocessable Content |
| trop de requêtes | 429 Too Many Requests (avec `Retry-After`) |
| erreur imprévue côté serveur | 500 Internal Server Error (sans détail technique exposé) |
| dépendance indisponible, surcharge | 503 Service Unavailable |

::: attention
**Ne jamais exposer de pile d'appels** ni de message technique interne dans une réponse 500 : c'est une fuite d'information exploitable. Journalisez le détail côté serveur, renvoyez un message générique.
:::

## 2.6 Différence avec les services web SOAP

**SOAP** (initialement Simple Object Access Protocol ; recommandation W3C, version 1.2 en 2003, seconde édition en 2007) est un protocole d'échange de messages XML. Chaque message est une **enveloppe** contenant un en-tête facultatif et un corps :

```xml
<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"
               xmlns:b="http://bibliotheque.example/emprunts">
  <soap:Header/>
  <soap:Body>
    <b:Emprunter>
      <b:lecteur>L042</b:lecteur>
      <b:livre>978-2-07</b:livre>
    </b:Emprunter>
  </soap:Body>
</soap:Envelope>
```

Le contrat est décrit par un fichier **WSDL** (Web Services Description Language) qui liste les opérations, les messages et leurs types (XML Schema). Des outils génèrent le code client à partir du WSDL. Une famille de normes (WS-Security, WS-ReliableMessaging, WS-AtomicTransaction, regroupées sous le nom WS-*) ajoute sécurité, fiabilité et transactions au niveau du message.

| Critère | REST | SOAP |
|---|---|---|
| Nature | style d'architecture | protocole normalisé |
| Orientation | ressources et représentations | opérations (appel de procédure) |
| Format | libre (JSON surtout) | XML obligatoire |
| Transport | HTTP | HTTP surtout, aussi SMTP, JMS |
| Usage de HTTP | méthodes, codes et cache exploités | presque toujours `POST`, erreurs dans un `soap:Fault` |
| Contrat | facultatif (OpenAPI) | obligatoire (WSDL) |
| Sécurité | TLS, OAuth 2.0, jetons | TLS, et WS-Security au niveau du message |
| Lourdeur | légère | verbeuse, outillage nécessaire |
| Terrain actuel | API web et mobiles, microservices | banques, assurances, administrations, systèmes existants |

SOAP reste très présent en intégration d'applications d'entreprise. Savoir l'appeler (par un adaptateur) est plus courant que de devoir en créer.

## 2.7 Forces et faiblesses du modèle REST

**Forces**

- **Interopérabilité** maximale : tout langage sait parler HTTP et JSON ; les navigateurs aussi.
- **Simplicité** et outillage universel (curl, Postman, navigateurs, passerelles d'API).
- **Cache** natif d'HTTP pour les lectures (`ETag`, `Cache-Control`).
- **Sans état** : facile à répartir sur plusieurs instances derrière un répartiteur de charge.
- **Evolutivité** au niveau 3 : le client suit des liens, le serveur peut changer ses URI.

**Faiblesses**

- **Couplage temporel** : le serveur doit être disponible au moment de l'appel.
- **Performance** : JSON est verbeux ; HTTP/1.1 traite une requête à la fois par connexion.
- Modèle requête-réponse : pas de **poussée** du serveur vers le client.
- **Sur-récupération ou sous-récupération** : une ressource renvoie trop ou pas assez de données pour un écran donné, ce qui multiplie les appels.
- Au niveau 3, effort de conception et clients rarement capables d'exploiter vraiment les liens.

## 2.8 Outils de mise en oeuvre

### Fastify

**Fastify** est un framework de serveur HTTP pour Node.js, choisi ici pour sa validation des entrées par **JSON Schema** (un langage qui décrit la structure attendue d'un document JSON) et sa méthode `inject` qui permet de tester sans réseau.

```typescript
import Fastify from 'fastify';

const app = Fastify({ logger: false });

// Route avec paramètre de chemin et réponse JSON
app.get<{ Params: { isbn: string } }>('/livres/:isbn', async (req, reply) => {
  const livre = catalogue.get(req.params.isbn);
  if (!livre) return reply.code(404).send({ message: 'inconnu' });
  return livre; // objet renvoyé = réponse 200 en JSON
});

// Validation du corps par JSON Schema : un corps non conforme déclenche une erreur 400
app.post('/livres', {
  schema: {
    body: {
      type: 'object',
      required: ['isbn', 'titre'],
      properties: { isbn: { type: 'string' }, titre: { type: 'string', minLength: 1 } },
    },
  },
}, async (req, reply) => reply.code(201).header('Location', '/livres/...').send(req.body));

// Gestionnaire d'erreurs global : toutes les erreurs passent ici
app.setErrorHandler((err, req, reply) => { /* choisir le code et le format */ });

await app.listen({ port: 3000, host: '127.0.0.1' });
```

Points à connaître pour le TP1 :

- l'objet `err` reçu par `setErrorHandler` possède `statusCode` et, pour une erreur de validation, une propriété `validation` ;
- `app.setNotFoundHandler` traite les routes inconnues ;
- `reply.type('...')` fixe l'en-tête `Content-Type` ;
- Fastify sait lire par défaut les corps `application/json` **et** `text/plain`.

### Postman et curl

**Postman** est un client HTTP graphique. Une **collection** regroupe des requêtes ; des **variables** (par exemple `{{base}}` = `http://localhost:3000`) évitent de répéter l'adresse ; l'onglet **Tests** (ou Post-response) contient du JavaScript exécuté après la réponse :

```javascript
pm.test('statut 200', () => pm.response.to.have.status(200));
pm.test('lien self présent', () => {
  const corps = pm.response.json();
  pm.expect(corps._links.self.href).to.be.a('string');
});
// réutiliser une valeur de la réponse dans la requête suivante
pm.collectionVariables.set('suivant', pm.response.json()._links.next.href);
```

Le **Collection Runner** exécute toute la collection et affiche le bilan des tests. Si Postman n'est pas utilisable (compte en ligne bloqué), **Bruno** (client libre, fichiers locaux) ou **curl** conviennent.

# Partie 3 - Introduction à la programmation réactive {: .saut}

## 3.1 Pourquoi un modèle réactif

Un service qui communique passe l'essentiel de son temps à **attendre** : une réponse réseau, une lecture disque, un message. Deux façons de gérer cette attente existent :

- un **fil d'exécution par requête** (modèle historique de nombreux serveurs Java) : le fil est bloqué pendant l'attente ; 10 000 requêtes simultanées demandent 10 000 fils et leur mémoire ;
- une **boucle d'événements** (Node.js) : un seul fil traite des événements (« la réponse est arrivée », « des données sont lisibles ») et n'attend jamais. Le travail est découpé en fonctions de rappel (callbacks), promesses (`Promise`) ou flux.

Une **promesse** représente **une** valeur future. Or beaucoup de communications produisent **plusieurs** valeurs dans le temps : les lignes d'une réponse en flux, les messages d'un chat, les mesures d'un capteur. La **programmation réactive** est un style de programmation dans lequel on manipule ces **flux de valeurs asynchrones** comme des objets à part entière, que l'on transforme et combine de façon déclarative.

## 3.2 Rappel : le patron de conception Observer

Le patron **Observer** (Gamma, Helm, Johnson, Vlissides, 1994) définit une relation un-à-plusieurs : un **sujet** maintient une liste d'**observateurs** et les notifie à chaque changement.

```typescript
interface Observateur<T> { notifier(valeur: T): void }

class Station<T> {                       // le sujet
  private observateurs: Observateur<T>[] = [];
  abonner(o: Observateur<T>) { this.observateurs.push(o); }
  desabonner(o: Observateur<T>) { this.observateurs = this.observateurs.filter((x) => x !== o); }
  publier(valeur: T) { for (const o of this.observateurs) o.notifier(valeur); }
}

const meteo = new Station<number>();
meteo.abonner({ notifier: (t) => console.log(`il fait ${t} degrés`) });
meteo.publier(21);
```

Ce patron est la base de la programmation réactive, mais il a des limites :

- il n'y a pas de notion de **fin** ni d'**erreur** : l'observateur ne sait pas si le flux est terminé ou s'il a échoué ;
- les observations ne se **composent** pas : filtrer, transformer, combiner deux sujets demande d'écrire de nouvelles classes ;
- oublier de se désabonner provoque des **fuites mémoire** ;
- le sujet **pousse** les valeurs sans savoir si l'observateur suit le rythme.

## 3.3 Observables avec RxJS

**ReactiveX** est une famille de bibliothèques (RxJava, Rx.NET, RxJS...) qui étend le patron Observer. **RxJS** est sa version JavaScript et TypeScript. Le projet Reactor (Java) suit les mêmes principes.

### Les quatre notions de base

- **Observable** : un flux de valeurs, qui peut émettre zéro, une ou plusieurs valeurs, puis éventuellement se terminer ou échouer.
- **Observer** : un objet avec trois fonctions, `next` (nouvelle valeur), `error` (échec, fin du flux) et `complete` (fin normale).
- **Subscription** (abonnement) : le lien actif entre les deux, que l'on peut rompre par `unsubscribe()`.
- **Opérateur** : une fonction qui prend un Observable et en renvoie un nouveau (transformé, filtré, combiné).

```typescript
import { Observable } from 'rxjs';

// Un Observable est une fonction d'abonnement : elle ne s'exécute qu'à l'abonnement (paresse)
const releves$ = new Observable<number>((abonne) => {
  abonne.next(18);
  abonne.next(21);
  const minuterie = setTimeout(() => { abonne.next(24); abonne.complete(); }, 1000);
  // fonction de nettoyage (teardown) : appelée à la fin, à l'erreur ou au désabonnement
  return () => clearTimeout(minuterie);
});

const abonnement = releves$.subscribe({
  next: (t) => console.log('relevé', t),
  error: (e) => console.error('échec', e),
  complete: () => console.log('fini'),
});
// abonnement.unsubscribe();  -> interrompt le flux et déclenche le nettoyage
```

Par convention, le nom d'une variable qui contient un Observable se termine par `$`.

Le **contrat** d'un Observable : des `next` en nombre quelconque, puis au plus un `error` **ou** un `complete`, puis plus rien.

### Froid et chaud

Un Observable **froid** (cold) démarre sa production à chaque abonnement : deux abonnés à un Observable qui lance une requête HTTP déclenchent deux requêtes. Un Observable **chaud** (hot) produit indépendamment des abonnés, qui reçoivent les valeurs émises après leur arrivée : les clics de souris, les messages d'un chat.

Un **Subject** est à la fois Observable et Observer : on peut y pousser des valeurs (`sujet.next(v)`) qui sont diffusées à tous ses abonnés. C'est le moyen le plus simple de créer un flux chaud :

| Type | Ce que reçoit un nouvel abonné |
|---|---|
| `Subject` | uniquement les valeurs émises après son abonnement |
| `BehaviorSubject(initiale)` | la dernière valeur, puis les suivantes |
| `ReplaySubject(n)` | les `n` dernières valeurs, puis les suivantes |

### Créer des Observables

| Fonction | Résultat |
|---|---|
| `of(1, 2, 3)` | émet les valeurs puis se termine |
| `from(tableau)`, `from(promesse)`, `from(iterableAsynchrone)` | convertit une source existante |
| `interval(ms)`, `timer(ms)` | émissions périodiques ou différées |
| `fromEvent(cible, 'nom')` | événements d'un émetteur (Node ou DOM) |
| `defer(() => source)` | crée la source **au moment de l'abonnement** (utile pour qu'une promesse soit relancée à chaque abonnement) |

## 3.4 Les opérateurs

Les opérateurs s'enchaînent avec `pipe`. Une lecture « diagramme de billes » décrit leur effet : chaque tiret est une unité de temps, chaque lettre une valeur, `|` la fin, `X` une erreur.

```text
source :        --1--2--3--4--|
map(x => x*10): --10-20-30-40-|
filter(pair):   -----2-----4--|
take(2):        --1--2|
```

```typescript
import { interval, map, filter, take, scan } from 'rxjs';

interval(100).pipe(              // 0, 1, 2, 3... toutes les 100 ms
  map((i) => 15 + (i % 10)),     // une température simulée
  filter((t) => t > 18),         // garder les valeurs au-dessus de 18
  scan((max, t) => Math.max(max, t), -Infinity),  // maximum cumulé, émis à chaque valeur
  take(5),                       // 5 valeurs puis fin (et désabonnement de la source)
).subscribe((m) => console.log('max courant', m));
```

### Familles d'opérateurs à connaître

| Famille | Opérateurs | Usage |
|---|---|---|
| Transformation | `map`, `scan`, `reduce`, `bufferCount`, `bufferTime` | changer ou accumuler les valeurs |
| Filtrage | `filter`, `take`, `takeUntil`, `distinctUntilChanged`, `debounceTime`, `throttleTime`, `sampleTime` | réduire le flux |
| Aplatissement | `mergeMap`, `concatMap`, `switchMap`, `exhaustMap` | pour chaque valeur, lancer un flux interne (souvent un appel réseau) |
| Combinaison | `merge`, `combineLatest`, `forkJoin`, `zip` | assembler plusieurs flux |
| Regroupement | `groupBy` | un sous-flux par clé |
| Erreurs et délais | `catchError`, `retry`, `timeout` | robustesse des appels distants |

**Les quatre opérateurs d'aplatissement** diffèrent par la façon dont ils traitent un nouveau flux interne quand le précédent n'est pas terminé :

| Opérateur | Comportement | Exemple d'usage |
|---|---|---|
| `mergeMap` | tous en parallèle | traiter des messages indépendants |
| `concatMap` | l'un après l'autre, dans l'ordre | écritures qui doivent rester ordonnées |
| `switchMap` | annule le précédent | recherche pendant la frappe : seule la dernière saisie compte |
| `exhaustMap` | ignore les nouveaux tant que le courant n'est pas fini | bouton « valider » cliqué plusieurs fois |

**Combinaisons** : `forkJoin` attend que **tous** les flux se terminent et émet un tableau (ou un objet) de leurs **dernières** valeurs : c'est l'équivalent réactif de `Promise.all`. `combineLatest` émet à chaque nouvelle valeur de l'un des flux, avec la dernière valeur de chacun.

```typescript
import { forkJoin, defer, timeout, retry, catchError, of } from 'rxjs';

// Deux appels distants simulés, lancés en parallèle à l'abonnement
const meteo$ = defer(() => fetch('http://meteo.example/paris').then((r) => r.json()));
const trafic$ = defer(() => fetch('http://trafic.example/paris').then((r) => r.json()));

forkJoin({ meteo: meteo$, trafic: trafic$ }).subscribe(({ meteo, trafic }) => console.log(meteo, trafic));

// Un appel protégé : délai maximal de 500 ms, puis valeur de repli
const prudent$ = meteo$.pipe(
  timeout({ first: 500 }),       // erreur si aucune valeur en 500 ms
  catchError(() => of({ indisponible: true })),  // remplace l'erreur par une valeur
);
```

`retry({ count: n, delay: ms })` se réabonne à la source après une erreur, au plus `n` fois. Avec une source froide créée par `defer`, chaque réabonnement relance l'appel.

### Le désabonnement comme annulation

Dans RxJS, se désabonner exécute la fonction de nettoyage de la source. C'est le mécanisme d'**annulation** : un `take(5)` qui a reçu ses cinq valeurs se désabonne de la source, ce qui peut interrompre une requête HTTP en cours si la source a prévu ce nettoyage. Côté navigateur et Node.js, l'annulation d'un `fetch` passe par un `AbortController` :

```typescript
const annulation = new AbortController();
fetch(url, { signal: annulation.signal });
annulation.abort(); // interrompt la requête ; fetch rejette avec une AbortError
```

## 3.5 La back-pressure

### Le problème

Quand un **producteur** émet plus vite que son **consommateur** ne traite, les valeurs en attente s'accumulent quelque part (dans une mémoire tampon) jusqu'à épuiser la mémoire. La **back-pressure** (contre-pression) est le mécanisme par lequel le consommateur **signale** au producteur de ralentir.

### Pousser ou tirer

- Dans un modèle **poussé** (push), le producteur décide du rythme : c'est le cas des Observables RxJS et des événements.
- Dans un modèle **tiré** (pull), le consommateur demande la valeur suivante quand il est prêt : c'est le cas des itérateurs et des générateurs asynchrones (`for await ... of`).

La spécification **Reactive Streams** (2015, reprise dans Java 9 sous le nom `Flow`, et dans Reactor) combine les deux : le consommateur appelle `request(n)` pour autoriser le producteur à lui envoyer `n` éléments au plus. C'est une back-pressure **sans perte**.

### Stratégies

| Stratégie | Principe | Perte de données | Opérateurs RxJS |
|---|---|---|---|
| Tampon | stocker en attendant | non, mais mémoire non bornée | `bufferTime`, `bufferCount` |
| Echantillonnage | ne garder qu'une valeur par période | oui | `sampleTime`, `throttleTime`, `auditTime` |
| Dernière valeur | ne garder que la plus récente | oui | `debounceTime`, `switchMap` |
| Abandon | ignorer pendant un traitement | oui | `exhaustMap` |
| Tirage (pull) | ne produire que sur demande | non | hors RxJS : itérateurs, flux Node, Reactive Streams |

::: attention
**Limite de RxJS.** RxJS 7 ne propose pas de back-pressure pilotée par le consommateur au sens de Reactive Streams : ses stratégies sont soit avec pertes (échantillonnage), soit avec tampon. Pour une back-pressure sans perte en Node.js, on s'appuie sur les **flux Node** (streams) et sur le contrôle de flux des protocoles (TCP, HTTP/2, donc gRPC), comme le TP2 le fait mesurer.
:::

### Les flux Node.js

Un flux Node (`stream`) traite les données morceau par morceau. Un flux possède un seuil de mémoire tampon (`highWaterMark`) : 64 Ko par défaut pour un flux d'octets depuis Node.js 22 (16 Ko auparavant), 16 objets pour un flux d'objets (valeurs mesurées avec Node.js 24 par `stream.getDefaultHighWaterMark`) :

- `flux.write(morceau)` renvoie `false` quand le tampon dépasse le seuil : le producteur **doit** attendre l'événement `'drain'` avant d'écrire à nouveau ;
- `source.pipe(destination)` et `pipeline(source, ..., destination)` appliquent cette règle automatiquement ;
- `Readable.from(iterable)` crée un flux de lecture à partir d'un itérable ou d'un générateur asynchrone. Le flux ne demande la valeur suivante au générateur que lorsque son propre tampon a de la place : la production est **tirée** par la consommation.

```typescript
import { Readable } from 'node:stream';

async function* nombres() {
  for (let i = 0; ; i++) yield `${i}\n`;  // générateur infini : ne produit que sur demande
}
const flux = Readable.from(nombres());   // pull : le générateur avance au rythme du lecteur
flux.pipe(process.stdout);               // pipe respecte la back-pressure de la sortie
```

Côté réseau, la back-pressure se propage jusqu'au client : si le client lit lentement, le tampon TCP du système se remplit, le socket du serveur refuse d'écrire (`write` renvoie `false`), et un flux bien construit cesse de produire.

## 3.6 Différence avec la programmation orientée objet

La programmation orientée objet organise le code autour d'**objets** qui encapsulent un **état** et l'exposent par des **méthodes** appelées par d'autres objets. La programmation réactive organise le code autour de **flux** de valeurs et de leurs **transformations**. Les deux se combinent (un service peut être un objet dont les méthodes renvoient des Observables), mais la façon de penser diffère :

| Question | Orienté objet (impératif) | Réactif |
|---|---|---|
| Unité de conception | l'objet et son état | le flux et ses transformations |
| Flux de contrôle | l'appelant appelle une méthode et attend son retour | la source émet, le pipeline réagit |
| Etat | variables mutables dans les objets | accumulé dans le flux (`scan`), peu de variables partagées |
| Temps et asynchronisme | gérés à part (callbacks, verrous, fils) | intégrés : délais, fenêtres, annulation sont des opérateurs |
| Composition | héritage, délégation | enchaînement d'opérateurs |
| Erreurs | exceptions remontant la pile d'appels | valeur `error` circulant dans le flux, interceptée par `catchError` |
| Lisibilité | familière | déclarative, mais courbe d'apprentissage et débogage plus difficile |

Ne pas confondre la **programmation réactive** (un style de code) et les **systèmes réactifs** au sens du Manifeste réactif (2014) : un système réactif est disponible, résilient, élastique et fondé sur les messages. La programmation réactive est un moyen, parmi d'autres, de construire de tels systèmes.

## 3.7 Exercice de prise en main de RxJS (15 minutes)

Dans le dossier du kit, créez un fichier `essai-rx.ts` et exécutez-le avec `$ npx tsx essai-rx.ts`.

1. A partir de `interval(200)`, produisez les dix premiers carrés (0, 1, 4, 9...) puis affichez « fini ».
2. Avec `from([3, 8, 1, 9, 4, 7])`, affichez la somme cumulée à chaque valeur, puis uniquement la somme finale (deux opérateurs différents).
3. Créez une fonction `appelLent(nom: string, ms: number)` qui renvoie un Observable émettant `nom` après `ms` millisecondes. Lancez trois appels de 300, 100 et 200 ms avec `forkJoin`, puis avec `concat` : mesurez et expliquez les deux durées totales.
4. Avec un `Subject<string>`, abonnez deux observateurs, poussez trois valeurs, puis abonnez un troisième observateur et poussez une quatrième valeur. Refaites l'expérience avec `ReplaySubject(2)` et comparez.
5. Ecrivez un Observable qui affiche « nettoyage » dans sa fonction de nettoyage ; vérifiez qu'elle s'exécute avec `take(1)`.

# Références

- RFC 9110, HTTP Semantics (2022) : https://www.rfc-editor.org/rfc/rfc9110
- RFC 9112, HTTP/1.1 (2022) : https://www.rfc-editor.org/rfc/rfc9112
- RFC 9457, Problem Details for HTTP APIs (2023) : https://www.rfc-editor.org/rfc/rfc9457
- RFC 8288, Web Linking (2017) : https://www.rfc-editor.org/rfc/rfc8288
- R. Fielding, Architectural Styles and the Design of Network-based Software Architectures (2000) : https://ics.uci.edu/~fielding/pubs/dissertation/top.htm
- M. Fowler, Richardson Maturity Model (2010) : https://martinfowler.com/articles/richardsonMaturityModel.html
- JSON Hypertext Application Language (draft-kelly-json-hal) : https://datatracker.ietf.org/doc/html/draft-kelly-json-hal
- SOAP 1.2, W3C : https://www.w3.org/TR/soap12/
- Enterprise Integration Patterns : https://www.enterpriseintegrationpatterns.com/
- RxJS, documentation : https://rxjs.dev/guide/overview
- Reactive Streams : https://www.reactive-streams.org/
- Manifeste réactif : https://www.reactivemanifesto.org/fr
- Node.js, Backpressuring in Streams : https://nodejs.org/en/learn/modules/backpressuring-in-streams
- Fastify, documentation : https://fastify.dev/docs/latest/
- Postman : https://www.postman.com/downloads/ ; Bruno : https://www.usebruno.com/
