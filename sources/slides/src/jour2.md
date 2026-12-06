<!-- jour: Jour 2 - REST réactif, versions, gRPC, WebSocket -->
# Communication interservices
<!-- titre -->
Jour 2 : API REST réactive et versions, gRPC, WebSocket, SSE et webhooks

8h30-12h00 et 13h00-16h30
---
# Programme du jour
| Horaire | Contenu |
|---|---|
| 8h30-10h00 | TP2 : API REST réactive et client réactif |
| 10h00-10h45 | TP3 : gestion des versions d'API |
| 10h45-11h45 | gRPC : RPC et REST, HTTP/2, Protobuf, modes |
| 11h45-12h00 | échauffement gRPC unary |
| 13h00-14h45 | TP4 : télémétrie gRPC bidirectionnelle |
| 14h45-15h30 | WebSocket, SSE, webhooks |
| 15h30-16h30 | TP5 : chat WebSocket réactif |
---
# Partie 4 - REST réactif et versions d'API
<!-- section -->
Composer des appels distants, répondre par un flux, faire évoluer un contrat
---
# Un point de terminaison non bloquant
```seq En parallèle : la latence est celle du plus lent
participants: Client, API, Catalogue, Avis, Prix
Client -> API: GET /livres/978-2-07/fiche
API ->> Catalogue: 100 ms
API ->> Avis: 150 ms
API ->> Prix: 200 ms
Catalogue --> API: notice
Avis --> API: avis
Prix --> API: prix
API --> Client: 200 OK (environ 200 ms au lieu de 450)
```
---
# Délais, relances, replis
- **Délai maximal** : sans lui, une dépendance lente bloque vos propres clients
- **Relance** : nombre limité, avec attente ; seulement pour une opération **idempotente**
- **Repli** : réponse dégradée mais utile, si le métier l'accepte
- **Disjoncteur** : cesser d'appeler une dépendance en échec pendant un temps

> Pire cas d'un appel protégé : délai 300 ms, 2 relances, 50 ms d'attente : 3 x 300 + 2 x 50 = **1 000 ms**
---
# Répondre par un flux : NDJSON
```text
{"isbn":"978-2-07","titre":"Premier"}
{"isbn":"978-2-08","titre":"Second"}
{"isbn":"978-2-09","titre":"Troisième"}
```
- Un document JSON par ligne, type `application/x-ndjson`
- HTTP/1.1 : `Transfer-Encoding: chunked` ; HTTP/2 : trames DATA
- Le client traite chaque ligne dès son arrivée
---
# Back-pressure de bout en bout
```flux La production suit la consommation
Générateur -> Flux Node : tiré ; Flux Node -> Socket : write() ; Socket -> Tampons TCP ; Tampons TCP -> Client
```
- `Readable.from(generateur)` : le générateur n'avance que s'il y a de la place
- Ignorer la valeur de `write()` : tout s'accumule en mémoire
- Client qui coupe : `finally` du générateur, on arrête de produire
---
# Consommer un flux côté client
```typescript
const rep = await fetch(url, { signal: annulation.signal });
const decodeur = new TextDecoder();
for await (const morceau of rep.body!) {
  const texte = decodeur.decode(morceau, { stream: true });
  // un morceau n'est pas une ligne : reconstituer les lignes
}
```
- Dans un `Observable` : désabonnement = `annulation.abort()`
---
# TP2 - API REST réactive
<!-- section -->
8h30-10h00 : synthèse composée, flux NDJSON tiré, contre-exemple poussé, client réactif
---
# Changements compatibles ou cassants
| Compatible en général | Cassant |
|---|---|
| ajouter un champ facultatif | supprimer ou renommer un champ |
| ajouter une route | changer le type d'un champ |
| ajouter un paramètre facultatif | rendre un paramètre obligatoire |

Clients en **lecteurs tolérants** : ignorer l'inconnu, ne lire que l'utile
---
# Stratégies de versionnement
| Stratégie | Exemple | Pour | Contre |
|---|---|---|---|
| URI | `/v2/livres/978-2-07` | visible, cache simple | plusieurs URI par ressource |
| paramètre | `?version=2` | simple | facile à oublier |
| en-tête | `Api-Version: 2` | URI stables | invisible |
| type de média | `Accept: application/vnd.biblio.livre.v2+json` | conforme à HTTP | plus complexe |

Négociation : `Vary: Accept`, sinon `406 Not Acceptable`
---
# Annoncer la fin d'une version
```http
Deprecation: @1767225600
Sunset: Thu, 31 Dec 2026 23:59:59 GMT
Link: </v3/livres/978-2-07>; rel="successor-version"
```
- `Deprecation` (RFC 9745, 2025) : `@` + horodatage Unix en secondes
- `Sunset` (RFC 8594) : date HTTP de retrait
- Toujours vérifier dans l'autre sens : `new Date(1767225600 * 1000).toISOString()`
---
# Faire cohabiter les versions
- Serveur : **une** logique métier, **une** conversion par version
- Client : **un adaptateur** par version vers son modèle interne
- Montants décimaux : jamais `Number("19.90") * 100`

> Migrer de v1 vers v2 ne doit toucher qu'un adaptateur
---
# TP3 - Gestion des versions d'API
<!-- section -->
10h00-10h45 : v1 et v2 par l'URI et par Accept, dépréciation, client multiversion
---
# Partie 5 - gRPC
<!-- section -->
RPC et REST, HTTP/2, Protocol Buffers, quatre modes
---
# RPC et REST
| | REST | gRPC |
|---|---|---|
| Abstraction | ressources | services et méthodes |
| Contrat | facultatif | `.proto` obligatoire |
| Format | JSON, texte | Protobuf, binaire |
| Transport | HTTP/1.1, 2 ou 3 | HTTP/2 |
| Flux | requête-réponse | unary et trois modes de flux |
| Navigateur | natif | gRPC-Web + passerelle |

gRPC : Google, 2015, dérivé de Stubby, hébergé par la CNCF
---
# HTTP/1.1 : une requête à la fois
```seq Blocage en tête de file
participants: Client, Serveur
Client -> Serveur: GET /a
Serveur --> Client: réponse a (lente)
Client -> Serveur: GET /b
Serveur --> Client: réponse b
```
---
# HTTP/2 : multiplexage
```seq Trames de plusieurs flux sur une connexion
participants: Client, Serveur
Client -> Serveur: HEADERS flux 1 (GET /a)
Client -> Serveur: HEADERS flux 3 (GET /b)
Serveur --> Client: DATA flux 3 (b, rapide)
Serveur --> Client: DATA flux 1 (a, partie 1)
Serveur --> Client: DATA flux 1 (a, fin)
```
Trames binaires, compression HPACK, **contrôle de flux** par flux
---
# Protocol Buffers
```protobuf
syntax = "proto3";
package meteo.v1;
service Meteo {
  rpc Prevision (DemandePrevision) returns (Prevision);
  rpc Releves (DemandeReleves) returns (stream Releve);
}
message Releve { string station_id = 1; double temperature = 2; int64 horodatage_ms = 3; }
```
- Le **numéro** identifie le champ, pas le nom
- proto3 : champ absent = valeur par défaut
---
# Encodage et taille
- Champ 1, `int32`, valeur 150 : `08 96 01` (varint)
- `Releve` d'exemple : **26 octets** en Protobuf, **74 octets** en JSON compact
- Mesure faite avec protobufjs et `JSON.stringify` : pas de ratio universel

Faire évoluer : ne jamais changer ni réutiliser un numéro, `reserved`, nouveau numéro pour un nouveau champ
---
# Les quatre modes
| Mode | Déclaration | Usage |
|---|---|---|
| unary | `rpc M (A) returns (B)` | requête-réponse |
| flux serveur | `returns (stream B)` | abonnement, résultats progressifs |
| flux client | `rpc M (stream A)` | lot, téléversement |
| bidirectionnel | `(stream A) returns (stream B)` | dialogue continu indépendant |
---
# Flux bidirectionnel
```seq Deux flux indépendants sur un même appel
participants: Client, Serveur
Client ->> Serveur: A1
Client ->> Serveur: A2
Serveur ->> Client: B1
Client ->> Serveur: A3
Serveur ->> Client: B2
Client ->> Serveur: fin d'envoi
Serveur --> Client: fin + statut
```
---
# Statuts, échéances, annulation
| Code | Nom |
|---|---|
| 0 | OK |
| 3 | INVALID_ARGUMENT |
| 4 | DEADLINE_EXCEEDED |
| 5 | NOT_FOUND |
| 6 | ALREADY_EXISTS |
| 14 | UNAVAILABLE (relance raisonnable) |

- **Toujours** fixer une échéance ; la propager aux appels suivants
- Métadonnées : jeton, identifiant de corrélation
---
# gRPC : forces et faiblesses
<!-- deux -->
**Forces**

- binaire compact, multiplexage
- contrat strict, code généré
- streaming bidirectionnel
- échéances, annulation, contrôle de flux

|||

**Faiblesses**

- pas d'appel direct du navigateur
- illisible sans outils
- infrastructure HTTP/2 nécessaire
- répartition de charge des connexions longues
---
# gRPC en Node.js
| Côté | Mode | Outils |
|---|---|---|
| serveur | unary | `call.request`, `callback(err, rep)` |
| serveur | flux serveur | `call.write`, `call.end`, `call.emit('error', ...)` |
| serveur | flux client | `data`, `end`, puis `callback` |
| serveur | bidirectionnel | `data`, `end`, `cancelled`, `write`, `end` |
| client | flux | `write` (false si plein), `end`, `cancel` |

`@grpc/grpc-js` + `@grpc/proto-loader`
---
# Echauffement : un appel unary (15 min)
- Lire `tp4-grpc/proto/telemetrie.proto`
- Implémenter `EnregistrerCapteur` et `enregistrer()` (étape 1 de la fiche TP4)
- Vérifier les statuts 3 et 6
---
# TP4 - Télémétrie gRPC
<!-- section -->
13h00-14h45 : supervision bidirectionnelle réactive, historique, envoi par lot
---
# Partie 6 - WebSocket, SSE, webhooks
<!-- section -->
Quand le serveur doit parler en premier
---
# Avant WebSocket
- **Polling** : redemander toutes les n secondes
- **Long polling** : le serveur garde la requête ouverte jusqu'à avoir une information
- Aujourd'hui : **SSE**, **WebSocket**, **webhooks**
---
# Server-Sent Events
```text
retry: 5000

id: 41
event: notification
data: {"titre":"Livre disponible","isbn":"978-2-07"}
```
- `text/event-stream`, réponse HTTP qui ne se ferme pas
- `EventSource` : reconnexion automatique, `Last-Event-ID`
- Serveur vers client, texte uniquement
---
# Webhooks
```seq Le fournisseur rappelle votre serveur
participants: Votre serveur, Fournisseur
Votre serveur -> Fournisseur: enregistrer une URL
Fournisseur ->> Votre serveur: POST événement signé
Votre serveur --> Fournisseur: 2xx immédiat
note Votre serveur: traitement différé, idempotent
```
Vérifier la signature, répondre vite, dédoublonner par identifiant
---
# WebSocket : la poignée de main
```http
GET /chat HTTP/1.1
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
```
```http
HTTP/1.1 101 Switching Protocols
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```
RFC 6455 (2011) ; exemple de la RFC vérifié avec `crypto`
---
# Trames et full-duplex
```seq Après le 101, les deux côtés émettent librement
participants: Client, Serveur
Client ->> Serveur: trame texte
Serveur ->> Client: trame texte
Serveur ->> Client: ping
Client ->> Serveur: pong
Client ->> Serveur: close 1000
Serveur ->> Client: close 1000
```
---
# Une connexion avec état
- Mémoire par connexion, même inactive
- Plusieurs instances : canal commun (pub/sub) et affinité de session
- Connexions mortes : **battement de coeur** ping/pong
- Reconnexion et reprise : à la charge du client
- Protocole applicatif à définir (champ `type`)
- Sécurité : `wss://`, contrôle de `Origin`, authentification à la poignée de main
---
# Comparaison
| | SSE | WebSocket | Webhook |
|---|---|---|---|
| Sens | serveur vers client | bidirectionnel simultané | serveur vers serveur |
| Transport | HTTP | TCP après poignée HTTP | HTTP POST |
| Reprise | intégrée | à coder | relances du fournisseur |
| Usage | notifications | chat, jeux, collaboratif | partenaires externes |
---
# WebSocket en Node.js et RxJS
```typescript
const wss = new WebSocketServer({ server: httpServeur });
wss.on('connection', (ws) => {
  ws.on('message', (d) => { for (const c of wss.clients) c.send(d.toString()); });
  ws.on('pong', () => { /* vivant */ });
});
```
```typescript
const notif$ = webSocket<Message>('ws://localhost:9000');   // rxjs/webSocket
notif$.subscribe((m) => console.log(m));
notif$.next({ type: 'abonnement', texte: 'alertes' });
```
---
# TP5 - Chat WebSocket réactif
<!-- section -->
15h30-16h30 : salons, historique, présence, battement de coeur, client RxJS, extension SSE
---
# Bilan du jour 2
- Réactif : composer, borner, annuler ; back-pressure tirée par la consommation
- Versions : contrats explicites, adaptateurs, dépréciation annoncée
- gRPC : contrat strict, HTTP/2, quatre modes, statuts et échéances
- WebSocket : connexion avec état, full-duplex, à protéger et à surveiller
- Demain : les systèmes de messages, RabbitMQ et Kafka
