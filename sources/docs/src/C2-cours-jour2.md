---
titre: Cours - Jour 2
sous_titre: API REST réactive et versions d'API, gRPC, WebSocket, SSE et webhooks
entete: Cours jour 2 - REST réactif, versions, gRPC, WebSocket
public: apprenant
meta: Mastère 1 - 12 apprenants - Jour 2 sur 3 - 8h30-12h00 et 13h00-16h30
---

# Partie 4 - API REST réactive et gestion des versions

Cette partie prolonge le jour 1 : elle applique la programmation réactive à une API REST (TP2), puis traite l'évolution d'une API dans le temps (TP3).

## 4.1 Un point de terminaison non bloquant

Un **point de terminaison** (endpoint) est une URI exposée par une API avec une méthode donnée, par exemple `GET /livres/:isbn`. Il est **non bloquant** quand, pendant qu'il attend des services dont il dépend (on les appelle services **amont**), il ne retient aucune ressource et laisse le serveur traiter d'autres requêtes. En Node.js, c'est le cas de tout code asynchrone bien écrit ; l'apport du style réactif est ailleurs : **composer** plusieurs appels distants de façon déclarative, avec leurs délais, relances et replis.

### Paralléliser les appels indépendants

Si une réponse dépend de trois appels amont indépendants de 100, 150 et 200 ms, les enchaîner coûte 100 + 150 + 200 = 450 ms ; les lancer en parallèle coûte environ 200 ms, la durée du plus lent.

```seq Appels amont en parallèle : la latence est celle du plus lent
participants: Client, API, Catalogue, Avis, Prix
Client -> API: GET /livres/978-2-07/fiche
API ->> Catalogue: requête (100 ms)
API ->> Avis: requête (150 ms)
API ->> Prix: requête (200 ms)
Catalogue --> API: notice
Avis --> API: avis
Prix --> API: prix
API --> Client: 200 OK, fiche assemblée (environ 200 ms)
```

### Délais, relances et replis

Un appel distant peut ne jamais répondre. Trois protections sont indispensables :

- **délai maximal** (timeout) : au-delà, on considère l'appel comme échoué. Sans délai, une dépendance lente immobilise les requêtes de vos propres clients ;
- **relance** (retry) : retenter un nombre limité de fois, avec une **attente** entre les tentatives (souvent croissante : attente exponentielle). On ne relance que des opérations **idempotentes** ou protégées contre la double exécution ;
- **repli** (fallback) : en cas d'échec définitif, renvoyer une réponse **dégradée** mais utile (« avis indisponibles ») plutôt qu'une erreur 500, si le métier l'accepte.

La **durée maximale** d'un appel protégé se calcule : avec un délai de 300 ms, deux relances et 50 ms d'attente entre tentatives, le pire cas est 3 x 300 + 2 x 50 = 1 000 ms. Ce calcul doit être compatible avec le délai que **vos** clients vous accordent.

Le **disjoncteur** (circuit breaker) va plus loin : après un certain nombre d'échecs consécutifs, il cesse d'appeler la dépendance pendant un temps et échoue immédiatement, ce qui la laisse récupérer et évite d'épuiser vos ressources. Il n'est pas implémenté dans les TP, mais il fait partie du vocabulaire attendu.

## 4.2 Répondre par un flux

### Le format NDJSON

Pour renvoyer un grand nombre d'éléments, on peut soit les paginer (jour 1), soit les **diffuser en flux** : le serveur envoie chaque élément dès qu'il est prêt, le client le traite dès sa réception. Le format **NDJSON** (Newline Delimited JSON, aussi appelé JSON Lines) est le plus simple : un document JSON complet par ligne, séparé par un saut de ligne. Il n'est pas normalisé par l'IETF ; le type de contenu usuel est `application/x-ndjson`.

```text
{"isbn":"978-2-07","titre":"Premier"}
{"isbn":"978-2-08","titre":"Second"}
{"isbn":"978-2-09","titre":"Troisième"}
```

Avec HTTP/1.1, une réponse dont la taille n'est pas connue à l'avance est envoyée en **morceaux** (`Transfer-Encoding: chunked`) ; avec HTTP/2, en trames successives. Le client n'a pas à attendre la fin pour commencer.

### La back-pressure de bout en bout

Si le client lit lentement, la chaîne suivante se remplit, puis se bloque, de proche en proche : tampon de réception du client, tampon TCP du système, socket du serveur. Un serveur qui produit son flux avec `Readable.from(generateur)` (jour 1, partie 3.5) ne fait avancer le générateur que lorsqu'il reste de la place dans le tampon : la production **suit** la consommation. A l'inverse, un serveur qui écrit sans tenir compte de la valeur de retour de `write()` accumule les données en mémoire.

```flux Chaîne de back-pressure d'une réponse en flux
Générateur -> Flux Node : tiré ; Flux Node -> Socket serveur : write() ; Socket serveur -> Tampons TCP ; Tampons TCP -> Client
```

Quand le client **coupe** la connexion, le serveur doit arrêter de produire. Avec un générateur, la fermeture du flux appelle sa méthode `return()`, ce qui exécute ses blocs `finally` : c'est l'endroit où libérer les ressources.

### Consommer un flux côté client

`fetch` fournit le corps de la réponse sous forme de flux d'octets (`rep.body`), que l'on peut parcourir avec `for await`. Il faut **décoder** les octets en texte (un caractère accentué peut être coupé entre deux morceaux, d'où l'option `stream: true` de `TextDecoder`) et **reconstituer** les lignes, car un morceau ne correspond pas forcément à une ligne.

```typescript
const rep = await fetch('http://localhost:4000/livres/flux', { signal: annulation.signal });
const decodeur = new TextDecoder();
for await (const morceau of rep.body!) {
  const texte = decodeur.decode(morceau, { stream: true });
  // texte peut contenir plusieurs lignes, ou une ligne incomplète à compléter au morceau suivant
}
```

Encapsuler cette lecture dans un `Observable` permet d'appliquer tous les opérateurs RxJS au flux, et de relier le **désabonnement** à l'**annulation** de la requête (`AbortController`, jour 1, partie 3.4).

## 4.3 Gérer les versions d'une API

### Changements compatibles et changements cassants

Un **changement compatible** (rétrocompatible) ne casse aucun client existant. Un **changement cassant** oblige les clients à évoluer.

| Compatible en général | Cassant |
|---|---|
| ajouter un champ facultatif dans une réponse | supprimer ou renommer un champ |
| ajouter une ressource ou une route | changer le type d'un champ (nombre devenu objet) |
| ajouter un paramètre facultatif | rendre obligatoire un paramètre facultatif |
| ajouter une valeur d'énumération (si les clients la tolèrent) | changer le sens d'une valeur ou d'un code de statut |

Les clients doivent être des **lecteurs tolérants** (tolerant reader) : ignorer les champs inconnus, ne lire que ce dont ils ont besoin. Cela rend compatibles de nombreux ajouts.

### Les stratégies de versionnement

| Stratégie | Exemple | Avantages | Inconvénients |
|---|---|---|---|
| Dans l'URI | `GET /v2/livres/978-2-07` | visible, simple, facile à router et à mettre en cache | une même ressource a plusieurs URI |
| Paramètre de requête | `GET /livres/978-2-07?version=2` | simple | facile à oublier, cache moins propre |
| En-tête personnalisé | `Api-Version: 2` | URI stables | invisible dans un navigateur, à documenter |
| Type de média (négociation de contenu) | `Accept: application/vnd.biblio.livre.v2+json` | conforme à HTTP, version par ressource | plus complexe, outillage moins direct |

Les types de média propres à un éditeur s'écrivent dans l'arbre `vnd.` (RFC 6838) avec le suffixe `+json` pour signaler un contenu JSON. Quand la réponse dépend de l'en-tête `Accept`, le serveur doit renvoyer `Vary: Accept` pour qu'un cache ne serve pas la v1 à un client qui a demandé la v2. Si aucun type demandé n'est disponible, la réponse est `406 Not Acceptable`.

### Annoncer la fin d'une version

Deux en-têtes normalisés signalent le cycle de vie d'une version :

- `Deprecation` (RFC 9745, 2025) : la ressource est ou sera dépréciée. Sa valeur est une date au format des champs structurés HTTP, `@` suivi d'un horodatage Unix en secondes : `Deprecation: @1767225600` pour le 1er janvier 2026 à 0 h UTC ;
- `Sunset` (RFC 8594, 2019) : date à laquelle la ressource cessera de répondre, au format de date HTTP : `Sunset: Thu, 31 Dec 2026 23:59:59 GMT`.

Un lien vers la version suivante peut être ajouté avec la relation `successor-version` (RFC 5829) : `Link: </v3/livres/978-2-07>; rel="successor-version"`.

::: encadre
**Calculer un horodatage Unix.** Nombre de secondes depuis le 1er janvier 1970 à 0 h UTC. En JavaScript : `Date.UTC(2026, 0, 1) / 1000` donne `1767225600` (les mois sont numérotés à partir de 0). Vérifiez toujours la valeur dans l'autre sens : `new Date(1767225600 * 1000).toISOString()`.
:::

### Faire cohabiter et consommer plusieurs versions

Côté serveur, les versions partagent la **même logique métier** et le même stockage ; seules les **représentations** diffèrent. On isole donc une fonction de conversion par version (le modèle interne vers le contrat v1, vers le contrat v2).

Côté client, on applique le même principe dans l'autre sens : un **adaptateur** par version convertit la représentation reçue vers le modèle interne du client. Le reste du code ne dépend que de ce modèle, et migrer de v1 vers v2 ne touche qu'un adaptateur.

::: attention
**Montants décimaux.** Si une version exprime un montant en texte décimal (`"19.90"`), ne le convertissez pas en centimes par `Number("19.90") * 100` : le calcul en virgule flottante peut donner `1989.9999999999998`. Travaillez sur la chaîne (partie entière et partie décimale) ou arrondissez explicitement.
:::

# Partie 5 - Le modèle gRPC {: .saut}

## 5.1 Appel de procédure distante et REST

Un **appel de procédure distante** (RPC, Remote Procedure Call) présente un service distant comme un ensemble de **fonctions** que l'on appelle comme des fonctions locales : `meteo.prevision({ ville: 'Lyon' })`. Le code client, généré ou chargé à partir d'un contrat, masque la sérialisation et le transport. C'est une idée ancienne (Sun RPC dans les années 1980, CORBA, Java RMI, SOAP).

**gRPC** est un cadre RPC publié en libre par Google en 2015, dérivé de son système interne Stubby, et hébergé par la Cloud Native Computing Foundation. Il repose sur **HTTP/2** pour le transport et sur **Protocol Buffers** pour le contrat et la sérialisation.

| Critère | REST | gRPC |
|---|---|---|
| Abstraction | ressources et représentations | services et méthodes |
| Contrat | facultatif (OpenAPI) | obligatoire (fichier `.proto`) |
| Format | texte, JSON en général | binaire, Protobuf |
| Transport | HTTP/1.1, HTTP/2 ou HTTP/3 | HTTP/2 |
| Flux | requête-réponse (flux possible par NDJSON ou SSE) | unary, flux serveur, flux client, bidirectionnel |
| Navigateurs | natif | non direct : passerelle gRPC-Web nécessaire |
| Outils de test | curl, navigateur, Postman | grpcurl, Postman (mode gRPC) |
| Usage typique | API publiques, web, mobile | communication interne entre services, faible latence, flux |

## 5.2 Les apports de HTTP/2

HTTP/2 (RFC 9113) conserve la sémantique d'HTTP (méthodes, codes, en-têtes) mais change complètement la façon de la transporter :

- **trames binaires** : chaque message est découpé en trames (HEADERS, DATA, WINDOW_UPDATE, RST_STREAM...) au lieu de texte ;
- **flux** (streams) : chaque échange requête-réponse est un flux numéroté ; une connexion porte de nombreux flux ;
- **multiplexage** : les trames de flux différents s'entrelacent sur **une seule connexion TCP**. En HTTP/1.1, une connexion ne traite qu'une requête à la fois, et une réponse lente bloque les suivantes (blocage en tête de file, head-of-line blocking) ; les navigateurs ouvrent alors plusieurs connexions en parallèle ;
- **compression des en-têtes** (HPACK) : les en-têtes répétés d'une requête à l'autre ne sont envoyés qu'une fois ;
- **contrôle de flux** par flux et par connexion : le récepteur annonce combien d'octets il accepte (fenêtre), et l'émetteur s'arrête quand la fenêtre est épuisée. C'est une back-pressure **intégrée au protocole**, dont gRPC hérite ;
- le « server push » de HTTP/2 a été abandonné par les navigateurs et n'est pas utilisé par gRPC.

```seq HTTP/1.1 : une requête à la fois par connexion
participants: Client, Serveur
Client -> Serveur: GET /a
Serveur --> Client: réponse a (lente)
Client -> Serveur: GET /b
Serveur --> Client: réponse b
```

```seq HTTP/2 : trames de plusieurs flux entrelacées sur une connexion
participants: Client, Serveur
Client -> Serveur: HEADERS flux 1 (GET /a)
Client -> Serveur: HEADERS flux 3 (GET /b)
Serveur --> Client: HEADERS + DATA flux 3 (b, rapide)
Serveur --> Client: DATA flux 1 (a, partie 1)
Serveur --> Client: DATA flux 1 (a, fin)
```

Le multiplexage supprime le blocage en tête de file **au niveau HTTP**, mais pas au niveau TCP : un paquet perdu retarde tous les flux de la connexion. HTTP/3 (RFC 9114) résout ce point en remplaçant TCP par QUIC, sur UDP.

## 5.3 Protocol Buffers

### Le contrat

**Protocol Buffers** (Protobuf) est un langage de description d'interface (IDL) et un format de sérialisation binaire. Le fichier `.proto` décrit les **messages** (structures de données) et les **services** (méthodes) :

```protobuf
syntax = "proto3";
package meteo.v1;

service Meteo {
  rpc Prevision (DemandePrevision) returns (Prevision);           // unary
  rpc Releves (DemandeReleves) returns (stream Releve);           // flux serveur
}

message DemandePrevision { string ville = 1; uint32 jours = 2; }
message Prevision { string ville = 1; repeated Jour jours = 2; }
message Jour { string date = 1; double min = 2; double max = 3; Ciel ciel = 4; }
message DemandeReleves { string station_id = 1; }
message Releve { string station_id = 1; double temperature = 2; int64 horodatage_ms = 3; }

enum Ciel { CIEL_INCONNU = 0; SOLEIL = 1; NUAGES = 2; PLUIE = 3; }
```

Points de syntaxe :

- chaque champ a un **type**, un **nom** et un **numéro** (`= 1`). Le numéro, pas le nom, identifie le champ dans les données binaires ;
- types scalaires : `string`, `bool`, `bytes`, `int32`, `int64`, `uint32`, `double`, `float`... ;
- `repeated` : liste ; `enum` : énumération, dont la première valeur doit valoir 0 ;
- en proto3, un champ absent prend sa **valeur par défaut** (0, chaîne vide, false) ; on ne distingue pas « absent » de « vaut 0 », sauf avec le mot-clé `optional` ;
- par convention, les noms de champs sont en `snake_case` ; les bibliothèques JavaScript les convertissent souvent en `camelCase` (`station_id` devient `stationId`).

### L'encodage binaire

Chaque champ est encodé par une **clé** (numéro de champ et type de codage) suivie de la valeur. Les entiers utilisent un codage de longueur variable (**varint**) : les petites valeurs prennent peu d'octets. Exemple classique de la documentation officielle : un champ numéro 1 de type `int32` valant 150 s'encode en trois octets, `08 96 01` (vérifié avec la bibliothèque protobufjs).

Pour le message `Releve` ci-dessus, avec `station_id = "PARIS-14"`, `temperature = 21.5` et `horodatage_ms = 1773561600000` (15 mars 2026 à 8 h UTC) : **26 octets** en Protobuf, contre **74 octets** pour le JSON compact équivalent avec les mêmes noms de champs (mesure faite avec protobufjs et `JSON.stringify`). L'écart vient de l'absence des noms de champs et du codage binaire des nombres. Il varie selon les messages : ne retenez pas un ratio universel.

### Faire évoluer un contrat sans casser les clients

- ne **jamais** changer le numéro ni le type d'un champ existant ;
- ne jamais **réutiliser** le numéro d'un champ supprimé : le déclarer `reserved 4;` ;
- ajouter un champ avec un **nouveau** numéro est compatible : les anciens clients l'ignorent, les nouveaux reçoivent sa valeur par défaut des anciens serveurs ;
- versionner le paquet (`meteo.v1`, `meteo.v2`) pour les changements cassants.

## 5.4 Les quatre modes de communication

| Mode | Déclaration | Usage |
|---|---|---|
| unary | `rpc M (A) returns (B)` | requête-réponse classique |
| flux serveur | `rpc M (A) returns (stream B)` | abonnement, téléchargement par morceaux, résultats progressifs |
| flux client | `rpc M (stream A) returns (B)` | envoi d'un lot, téléversement, agrégation |
| bidirectionnel | `rpc M (stream A) returns (stream B)` | dialogue continu, les deux côtés émettent indépendamment |

```seq Unary
participants: Client, Serveur
Client -> Serveur: requête A
Serveur --> Client: réponse B + statut
```

```seq Flux serveur
participants: Client, Serveur
Client -> Serveur: requête A
Serveur --> Client: B1
Serveur --> Client: B2
Serveur --> Client: B3 puis statut OK
```

```seq Flux client
participants: Client, Serveur
Client ->> Serveur: A1
Client ->> Serveur: A2
Client ->> Serveur: A3 puis fin d'envoi
Serveur --> Client: réponse B + statut
```

```seq Flux bidirectionnel : deux flux indépendants sur un même appel
participants: Client, Serveur
Client ->> Serveur: A1
Client ->> Serveur: A2
Serveur ->> Client: B1
Client ->> Serveur: A3
Serveur ->> Client: B2
Client ->> Serveur: fin d'envoi
Serveur --> Client: fin + statut
```

Dans le mode bidirectionnel, les deux flux sont **indépendants** : le serveur peut répondre après chaque message, après plusieurs, ou à son propre rythme. La fin de l'envoi par le client (« half-close ») ne termine pas l'appel : le serveur peut encore émettre jusqu'à ce qu'il termine à son tour.

## 5.5 Statuts, échéances, métadonnées et annulation

**Statuts.** Chaque appel se termine par un code de statut gRPC (distinct des codes HTTP) et un message :

| Code | Nom | Sens |
|---|---|---|
| 0 | OK | succès |
| 1 | CANCELLED | annulé, en général par le client |
| 3 | INVALID_ARGUMENT | argument invalide, indépendamment de l'état du système |
| 4 | DEADLINE_EXCEEDED | échéance dépassée avant la fin |
| 5 | NOT_FOUND | entité demandée introuvable |
| 6 | ALREADY_EXISTS | l'entité à créer existe déjà |
| 7 | PERMISSION_DENIED | pas le droit |
| 8 | RESOURCE_EXHAUSTED | quota ou ressource épuisés |
| 9 | FAILED_PRECONDITION | état du système incompatible avec l'opération |
| 12 | UNIMPLEMENTED | méthode non implémentée |
| 13 | INTERNAL | erreur interne |
| 14 | UNAVAILABLE | service momentanément indisponible : une relance est raisonnable |
| 16 | UNAUTHENTICATED | identification absente ou invalide |

La liste complète compte 17 codes (0 à 16) ; voir la documentation gRPC.

**Echéances** (deadlines). Le client fixe l'instant limite de l'appel ; au-delà, l'appel échoue avec `DEADLINE_EXCEEDED` des deux côtés. gRPC recommande de **toujours** fixer une échéance. Elle se propage naturellement : un serveur qui appelle à son tour un autre service doit lui transmettre le temps qui reste.

**Métadonnées.** Paires clé-valeur transmises comme en-têtes HTTP/2 : jeton d'authentification, identifiant de corrélation pour le traçage.

**Annulation.** Le client peut annuler un appel en cours (`call.cancel()`), ce qui libère les ressources du serveur ; le serveur en est informé (événement `cancelled`).

## 5.6 Forces et faiblesses de gRPC

**Forces** : performance (binaire compact, multiplexage, connexion persistante) ; contrat strict et génération de code dans une dizaine de langages ; quatre modes dont le streaming bidirectionnel ; échéances, annulation et contrôle de flux intégrés.

**Faiblesses** : pas d'appel direct depuis un navigateur (gRPC-Web et une passerelle sont nécessaires) ; messages binaires illisibles sans outillage ; répartiteurs de charge et pare-feu doivent comprendre HTTP/2 ; les connexions persistantes compliquent la répartition de charge (une connexion reste attachée à une instance) ; couplage fort au contrat partagé entre équipes.

## 5.7 Mise en oeuvre en Node.js

Deux paquets : **@grpc/grpc-js** (le client et le serveur) et **@grpc/proto-loader** (lecture du `.proto` à l'exécution, sans génération de code). Les types TypeScript peuvent être écrits à la main ou générés (outil `proto-loader-gen-types`).

```typescript
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

const def = protoLoader.loadSync('meteo.proto', { keepCase: false, longs: Number, enums: String, defaults: true });
const meteo = (grpc.loadPackageDefinition(def) as any).meteo.v1;

// Serveur : une fonction par méthode du service
const serveur = new grpc.Server();
serveur.addService(meteo.Meteo.service, {
  Prevision(call: any, callback: grpc.sendUnaryData<any>) {                // unary
    if (!call.request.ville) return callback({ code: grpc.status.INVALID_ARGUMENT, details: 'ville obligatoire' });
    callback(null, { ville: call.request.ville, jours: [] });
  },
  Releves(call: any) {                                                     // flux serveur
    call.write({ stationId: call.request.stationId, temperature: 12.5, horodatageMs: Date.now() });
    call.end();                                                            // fin du flux, statut OK
  },
});
serveur.bindAsync('127.0.0.1:50052', grpc.ServerCredentials.createInsecure(), () => console.log('prêt'));

// Client
const client = new meteo.Meteo('localhost:50052', grpc.credentials.createInsecure());
client.Prevision({ ville: 'Lyon', jours: 3 }, { deadline: Date.now() + 1000 }, (err: any, rep: any) => { /* ... */ });
const flux = client.Releves({ stationId: 'LYON-03' });
flux.on('data', (r: any) => console.log(r));
flux.on('end', () => console.log('fin'));
flux.on('error', (e: grpc.ServiceError) => console.log(e.code, e.details));
```

A connaître pour le TP4 :

| Côté | Mode | Objet reçu | Méthodes et événements utiles |
|---|---|---|---|
| serveur | unary | `call` (requête dans `call.request`) et `callback` | `callback(erreur, reponse)` |
| serveur | flux serveur | `call` (écriture) | `call.write(m)`, `call.end()`, `call.emit('error', {code, details})` |
| serveur | flux client | `call` (lecture) et `callback` | événements `data`, `end` ; puis `callback` |
| serveur | bidirectionnel | `call` (lecture et écriture) | `data`, `end`, `cancelled`, `write`, `end` |
| client | flux client et bidirectionnel | objet appel | `write(m)` (renvoie `false` si le tampon est plein), `end()`, `cancel()` |

`credentials.createInsecure()` désactive TLS : acceptable sur un poste de développement, jamais en production.

# Partie 6 - WebSocket, SSE et webhooks {: .saut}

## 6.1 Quand le serveur doit parler en premier

HTTP est conçu pour que le **client** parle en premier. Or beaucoup d'applications ont besoin que le serveur **pousse** une information dès qu'elle existe : un message de chat, une alerte, une notification de paiement. Trois techniques historiques et trois modèles actuels répondent à ce besoin :

- **interrogation périodique** (polling) : le client redemande toutes les n secondes. Simple, mais du trafic inutile et un délai jusqu'à n secondes ;
- **interrogation longue** (long polling) : le serveur garde la requête ouverte jusqu'à ce qu'il ait une information, puis le client relance immédiatement ;
- **SSE**, **WebSocket** et **webhooks**, décrits ci-dessous.

## 6.2 Server-Sent Events (SSE)

**SSE** est défini dans la norme HTML (WHATWG). Le client ouvre une requête HTTP ordinaire ; le serveur répond avec le type `text/event-stream` et **ne ferme pas** la réponse : il y écrit des événements au fil de l'eau.

Format d'un événement : des lignes `champ: valeur`, terminées par une ligne vide.

```text
retry: 5000

id: 41
event: notification
data: {"titre":"Livre disponible","isbn":"978-2-07"}

id: 42
data: message sur
data: deux lignes
```

| Champ | Rôle |
|---|---|
| `data` | contenu ; plusieurs lignes `data` sont concaténées avec un saut de ligne |
| `event` | type d'événement (par défaut `message`) |
| `id` | identifiant ; le navigateur le renvoie dans l'en-tête `Last-Event-ID` en cas de reconnexion |
| `retry` | délai de reconnexion en millisecondes |

Côté navigateur, l'objet `EventSource` gère la connexion et **se reconnecte automatiquement** :

```javascript
const source = new EventSource('/notifications/flux');
source.addEventListener('notification', (e) => console.log(JSON.parse(e.data)));
```

**Caractéristiques** : unidirectionnel (serveur vers client) ; texte uniquement ; HTTP ordinaire, donc compatible avec les proxys, l'authentification et les outils existants ; reconnexion et reprise intégrées. Limite : avec HTTP/1.1, un navigateur ouvre au plus 6 connexions simultanées par domaine, toutes requêtes confondues (problème qui disparaît avec HTTP/2).

## 6.3 Webhooks

Un **webhook** est un **rappel HTTP** d'un serveur vers un autre serveur : votre système enregistre une URL auprès d'un fournisseur (paiement, dépôt de code, messagerie), qui y envoie une requête `POST` à chaque événement.

```seq Webhook : le fournisseur rappelle votre serveur
participants: Votre serveur, Fournisseur
Votre serveur -> Fournisseur: enregistrer https://vous.example/hooks/paiement
Fournisseur --> Votre serveur: 201 abonnement créé
bloc: plus tard, un paiement est exécuté
Fournisseur ->> Votre serveur: POST /hooks/paiement (événement signé)
Votre serveur --> Fournisseur: 2xx immédiat
note Votre serveur: traitement différé
```

Règles de conception :

- **vérifier la signature** : le fournisseur signe le corps avec un secret partagé (souvent HMAC-SHA256) ; sans vérification, n'importe qui peut appeler votre URL ;
- **répondre vite** (2xx) puis traiter en différé, car le fournisseur applique un délai court ;
- **traitement idempotent** : le fournisseur relance en cas d'échec ou de délai dépassé, donc un même événement peut arriver plusieurs fois ; on le reconnaît par son identifiant ;
- l'ordre d'arrivée n'est pas garanti.

Le webhook est un modèle **asynchrone sans broker** : son seul intermédiaire est le mécanisme de relance du fournisseur. L'initiative Standard Webhooks propose des conventions communes de signature et d'en-têtes.

## 6.4 WebSocket

### Principe

**WebSocket** (RFC 6455, 2011) établit une connexion **permanente** et **bidirectionnelle simultanée** (full-duplex : les deux côtés émettent en même temps, sans attendre leur tour) entre un client et un serveur, au-dessus d'une connexion TCP. La connexion commence par une requête HTTP qui demande un **changement de protocole** :

```http
GET /chat HTTP/1.1
Host: serveur.example
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://app.example
```

```http
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

`Sec-WebSocket-Accept` est l'encodage base64 de l'empreinte SHA-1 de la clé du client concaténée à une constante fixée par la RFC. Il prouve que le serveur a compris la demande de WebSocket. (Exemple de la RFC 6455, vérifié avec le module `crypto` de Node.js.)

Après la réponse 101, HTTP n'est plus utilisé : les deux côtés échangent des **trames** WebSocket.

| Type de trame (opcode) | Rôle |
|---|---|
| texte (0x1) | message UTF-8, en pratique souvent du JSON |
| binaire (0x2) | octets quelconques |
| close (0x8) | fermeture, avec un code (1000 normale, 1001 départ ; 1006 signale localement une coupure anormale et n'est jamais envoyé dans une trame) |
| ping (0x9) et pong (0xA) | vérifier que l'autre côté est toujours là |

Les trames du client vers le serveur sont **masquées** (combinées à une clé aléatoire), pour empêcher l'empoisonnement des caches intermédiaires.

```seq WebSocket : poignée de main HTTP puis échanges full-duplex
participants: Client, Serveur
Client -> Serveur: GET + Upgrade: websocket
Serveur --> Client: 101 Switching Protocols
bloc: connexion ouverte, les deux côtés émettent librement
Client ->> Serveur: trame texte
Serveur ->> Client: trame texte
Serveur ->> Client: trame texte
Serveur ->> Client: ping
Client ->> Serveur: pong
Client ->> Serveur: close 1000
Serveur ->> Client: close 1000
```

### Une communication avec état

Une connexion WebSocket est **stateful** (avec état) : le serveur garde en mémoire, pour chaque client connecté, sa connexion et le contexte associé (identité, salon rejoint). Conséquences :

- **mémoire** : chaque connexion ouverte coûte des ressources, même inactive ;
- **passage à l'échelle** : avec plusieurs instances du serveur, deux clients d'un même salon peuvent être connectés à des instances différentes. Il faut un canal commun entre instances (un système publish/subscribe : Redis, NATS, Kafka) et souvent une **affinité de session** au répartiteur de charge ;
- **détection des connexions mortes** : une coupure réseau brutale ne prévient personne. On envoie des `ping` périodiques et l'on ferme les connexions qui ne répondent plus (**battement de coeur**, heartbeat) ;
- **reconnexion** : c'est au client de se reconnecter (avec une attente croissante) et de récupérer ce qu'il a manqué ; WebSocket ne fournit ni reprise ni garantie de livraison ;
- **protocole applicatif** : WebSocket transporte des messages sans en définir le sens. Il faut définir son propre protocole (par exemple des objets JSON avec un champ `type`) ou utiliser un sous-protocole (`Sec-WebSocket-Protocol`).

**Sécurité** : utiliser `wss://` (WebSocket sur TLS) ; vérifier l'en-tête `Origin` à la poignée de main, car les navigateurs n'appliquent pas la politique de même origine aux WebSocket ; authentifier pendant la poignée de main (cookie, jeton) ; valider chaque message reçu et limiter leur taille.

## 6.5 Comparaison

| Critère | Long polling | SSE | WebSocket | Webhook |
|---|---|---|---|---|
| Sens | serveur vers client (simulé) | serveur vers client | bidirectionnel simultané | serveur vers serveur |
| Transport | HTTP | HTTP | TCP après poignée de main HTTP | HTTP (POST) |
| Connexion | répétée | permanente | permanente | ponctuelle |
| Format | libre | texte | texte ou binaire | libre (JSON) |
| Reconnexion et reprise | à coder | intégrées (`Last-Event-ID`) | à coder | relances du fournisseur |
| Navigateur | oui | oui (`EventSource`) | oui (`WebSocket`) | sans objet |
| Cas d'usage | compatibilité ancienne | notifications, fils d'actualité, progression | chat, jeux, édition collaborative | intégration entre organisations |

## 6.6 Mise en oeuvre en Node.js

### Serveur avec la bibliothèque ws

```typescript
import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

const httpServeur = http.createServer();                  // le même port sert HTTP et WebSocket
const wss = new WebSocketServer({ server: httpServeur });

wss.on('connection', (ws, req) => {
  console.log('connexion depuis', req.socket.remoteAddress);
  ws.on('message', (donnees) => {                         // donnees : Buffer
    const texte = donnees.toString();
    for (const client of wss.clients) {                   // diffusion à tous les clients ouverts
      if (client.readyState === WebSocket.OPEN) client.send(texte);
    }
  });
  ws.on('close', (code) => console.log('fermeture', code));
  ws.on('pong', () => { /* le client a répondu au dernier ping */ });
});
httpServeur.listen(9000);
```

Méthodes utiles : `ws.send(texte)`, `ws.ping()`, `ws.close(code)`, `ws.terminate()` (coupure immédiate, sans échange de trames de fermeture).

### Clients

Node.js 22 et les navigateurs fournissent un objet `WebSocket` natif (`onopen`, `onmessage`, `onclose`, `send`). Avec RxJS, la fonction `webSocket` de `rxjs/webSocket` crée un **WebSocketSubject** : on s'y abonne pour recevoir (les messages JSON sont décodés automatiquement), on appelle `next(objet)` pour envoyer, et `complete()` pour fermer.

```typescript
import { webSocket } from 'rxjs/webSocket';

const notif$ = webSocket<{ type: string; texte: string }>('ws://localhost:9000');
notif$.subscribe({ next: (m) => console.log(m.texte), error: (e) => console.error('coupure', e) });
notif$.next({ type: 'abonnement', texte: 'alertes' });   // envoyé dès l'ouverture de la connexion
```

Comme c'est un Observable, les opérateurs s'appliquent : `filter` par type de message, `retry` avec attente pour la reconnexion, `bufferTime` pour regrouper un affichage.

# Références

- Node.js, Backpressuring in Streams : https://nodejs.org/en/learn/modules/backpressuring-in-streams
- NDJSON : https://github.com/ndjson/ndjson-spec
- RFC 6838, Media Type Specifications : https://www.rfc-editor.org/rfc/rfc6838
- RFC 9745, The Deprecation HTTP Response Header Field (2025) : https://www.rfc-editor.org/rfc/rfc9745
- RFC 8594, The Sunset HTTP Header Field (2019) : https://www.rfc-editor.org/rfc/rfc8594
- RFC 5829, Link Relation Types for Simple Version Navigation : https://www.rfc-editor.org/rfc/rfc5829
- M. Fowler, Tolerant Reader : https://martinfowler.com/bliki/TolerantReader.html
- RFC 9113, HTTP/2 (2022) : https://www.rfc-editor.org/rfc/rfc9113
- RFC 9114, HTTP/3 (2022) : https://www.rfc-editor.org/rfc/rfc9114
- gRPC, concepts : https://grpc.io/docs/what-is-grpc/core-concepts/
- gRPC, codes de statut : https://grpc.io/docs/guides/status-codes/
- gRPC, échéances : https://grpc.io/docs/guides/deadlines/
- Protocol Buffers, proto3 : https://protobuf.dev/programming-guides/proto3/
- Protocol Buffers, encodage : https://protobuf.dev/programming-guides/encoding/
- grpc-node : https://github.com/grpc/grpc-node ; gRPC-Web : https://github.com/grpc/grpc-web ; grpcurl : https://github.com/fullstorydev/grpcurl
- RFC 6455, The WebSocket Protocol (2011) : https://www.rfc-editor.org/rfc/rfc6455
- RFC 8441, WebSocket sur HTTP/2 : https://www.rfc-editor.org/rfc/rfc8441
- WHATWG, Server-sent events : https://html.spec.whatwg.org/multipage/server-sent-events.html
- MDN, WebSocket : https://developer.mozilla.org/fr/docs/Web/API/WebSocket ; EventSource : https://developer.mozilla.org/fr/docs/Web/API/EventSource
- ws : https://github.com/websockets/ws
- RxJS webSocket : https://rxjs.dev/api/webSocket/webSocket
- Standard Webhooks : https://www.standardwebhooks.com/
