<!-- jour: Jour 1 - Modèles, REST, programmation réactive -->
# Communication interservices
<!-- titre -->
Jour 1 : modèles de communication, REST et HTTP, programmation réactive

8h30-12h00 et 13h00-16h30

---
# Les trois jours
| Jour | Matin | Après-midi |
|---|---|---|
| 1 | Modèles de communication, REST et HTTP | TP1 API REST niveau 3, programmation réactive |
| 2 | TP2 API réactive, TP3 versions, gRPC | TP4 gRPC bidirectionnel, WebSocket, TP5 chat |
| 3 | Messages, RabbitMQ, TP6 | Kafka, TP7, garanties de livraison, synthèse |

- 7 TP indépendants, chacun avec un squelette et des critères de réussite observables
- Chaque TP se termine par un fichier `USAGE-IA.md`

---
# Objectifs
- **Décider** du modèle et de la technologie pour faire communiquer deux services distants
- **Différencier** synchrone bloquant, synchrone non bloquant, asynchrone
- **Identifier** les forces et faiblesses de chaque modèle
- **Mettre en oeuvre** REST, gRPC, WebSocket, RabbitMQ, Kafka en TypeScript
- **Distinguer** application distribuée et intégration d'applications d'entreprise

---
# Vérification des postes
- `node outils/verifier-poste.mjs` : toutes les lignes en `[OK]`
- `npm run typecheck` : aucune erreur
- Images Docker du jour 3 déjà téléchargées ?

> Un problème de poste se règle maintenant, pas au jour 3.

---
# Partie 1 - La communication interservices
<!-- section -->
Local ou distant, couplage, catégories de modèles, caractéristiques architecturales, intégration d'applications

---
# Appel local, appel interservices
<!-- deux -->
**Appel local**

- même processus, mémoire partagée
- nanosecondes
- réussit ou lève une exception
- appelant et appelé compilés ensemble

|||

**Appel interservices**

- frontière de processus et réseau
- sérialisation, transport, désérialisation
- dixièmes de milliseconde à secondes
- échec, délai dépassé, **issue inconnue**
- versions déployées séparément

---
# Un ordre de grandeur mesuré
| Opération (poste de préparation, Node.js 24) | Durée |
|---|---|
| appel de fonction | 1,5 à 2 ns |
| requête HTTP vers 127.0.0.1, médiane de 2 000 | 0,18 à 0,23 ms |
| rapport | environ 100 000 |

- Sans réseau physique, sans base de données, sans TLS
- A refaire sur votre machine : `npx tsx outils/mesure-latence.ts`

---
# Les huit illusions du réseau
<!-- deux -->
1. le réseau est fiable
2. la latence est nulle
3. la bande passante est infinie
4. le réseau est sûr

|||

5. la topologie ne change pas
6. il y a un seul administrateur
7. le coût de transport est nul
8. le réseau est homogène

P. Deutsch, J. Gosling (Sun, années 1990)

---
# Le couplage
- **Temporel** : l'appelé doit être disponible au même moment
- **De localisation** : l'appelant doit connaître l'adresse de l'appelé
- **De format** : les deux parties partagent un contrat

Chaîne synchrone A vers B vers C, B et C à 99,9 % : A plafonne à **99,8 %**, soit environ 17,5 h d'indisponibilité par an au lieu de 8,8 h.

---
# Synchrone bloquant
```seq L'appelant attend la réponse complète
participants: Service A, Service B
Service A -> Service B: requête
note Service A: attend
Service B --> Service A: réponse complète
```
REST classique, SOAP, gRPC unary utilisé séquentiellement

---
# Synchrone non bloquant
```seq La réponse est traitée au fil de son arrivée
participants: Service A, Service B
Service A -> Service B: requête
note Service A: continue d'autres traitements
Service B --> Service A: élément 1
Service B --> Service A: élément 2
Service B --> Service A: fin
```
Client HTTP réactif, flux gRPC, WebSocket

---
# Asynchrone
```seq Un intermédiaire conserve le message
participants: Emetteur, Broker, Destinataire
Emetteur ->> Broker: message
Broker --> Emetteur: accusé de dépôt
Broker ->> Destinataire: message (plus tard)
Destinataire --> Broker: acquittement
```
Files RabbitMQ, sujets Kafka, webhooks

---
# Bloquant, dans un monde Node.js
- Node.js ne bloque jamais son fil d'exécution sur une entrée-sortie
- Dans ce cours, **bloquant** = le client attend la réponse **complète** avant de continuer
- **Réactif** = la réponse est traitée comme un **flux**, au fil de l'eau, avec possibilité de ralentir le producteur

---
# Les caractéristiques architecturales
| Caractéristique | Synchrone bloquant | Non bloquant | Asynchrone |
|---|---|---|---|
| Latence perçue | toute la chaîne | premiers éléments tôt | dépôt immédiat |
| Tenue aux pannes | faible | faible à moyenne | forte |
| Couplage temporel | fort | fort | faible |
| Simplicité | forte | moyenne | moyenne à faible |
| Cohérence | immédiate | immédiate | à terme |

---
# Intégration d'applications d'entreprise
| | Application distribuée | Intégration d'applications |
|---|---|---|
| Conception | commune | séparée, applications existantes |
| Données | modèle partagé | hétérogènes, à traduire |
| Code | maîtrisé | partiel ou nul (progiciels) |
| Evolution | coordonnée | indépendante |

Styles (Hohpe et Woolf) : transfert de fichiers, base partagée, appel distant, **messagerie**

---
# Motifs d'intégration
- **Adaptateur** : exposer une application existante selon un protocole commun
- **Traducteur** : convertir un format de message en un autre
- **Modèle canonique** : un format pivot, un traducteur par application
- **Routeur selon le contenu** : orienter selon la valeur du message
- **Couche anticorruption** : protéger son modèle du modèle externe
- Regroupés dans un **ESB** ou une **iPaaS**

---
# Atelier : quel modèle choisir ? (15 min, en binôme)
1. Une application mobile affiche le détail d'une commande
2. Un courriel de confirmation après chaque paiement
3. 5 000 capteurs, une mesure par seconde
4. Position des livreurs en direct sur un tableau de bord
5. Facturation, analyse et fidélité réagissent à chaque commande payée
6. Une banque partenaire signale un virement exécuté
7. Intégrer le progiciel comptable et le nouveau CRM
8. Un calcul de prix appelle un service de taux de change

Pour chacun : modèle, technologie, caractéristique déterminante, risque principal

---
# Partie 2 - Le modèle REST appliqué à HTTP
<!-- section -->
Rappels HTTP, Richardson, HATEOAS et HAL, erreurs, REST et SOAP

---
# Quiz REST (15 min, à main levée, non noté)
<!-- deux -->
1. Quelle méthode pour **remplacer entièrement** une ressource ?
2. PUT est-il **idempotent** ? Et POST ?
3. Code de réponse d'une **création** réussie, et en-tête associé ?
4. Différence entre **401** et **403** ?
5. Que signifie « **sans état** » pour une API REST ?
|||
6. Quel en-tête indique le **format du corps envoyé** ? Le **format souhaité** en réponse ?
7. Ressource **introuvable** : quel code ? Erreur **imprévue** du serveur ?
8. GET peut-il **modifier** des données ?
9. A quoi sert un **ETag** ?
10. Avez-vous déjà entendu parler de **HATEOAS** ou de **HAL** ?

---
# Un message HTTP
```http
POST /emprunts HTTP/1.1
Host: bibliotheque.example
Content-Type: application/json
Accept: application/json

{"lecteur": "L042", "livre": "978-2-07"}
```
```http
HTTP/1.1 201 Created
Location: /emprunts/E1093
Content-Type: application/json
```

---
# Méthodes : sûres et idempotentes
| Méthode | Usage | Sûre | Idempotente |
|---|---|---|---|
| GET, HEAD, OPTIONS | lire, capacités | oui | oui |
| POST | créer, déclencher | non | non |
| PUT | remplacer | non | oui |
| PATCH | modifier partiellement | non | non en général |
| DELETE | supprimer | non | oui |

**Idempotente** : relançable sans risque après une coupure réseau

---
# Les contraintes REST (Fielding, 2000)
1. Client-serveur
2. **Sans état**
3. Cache
4. **Interface uniforme** : URI, représentations, messages auto-descriptifs, **HATEOAS**
5. Système en couches
6. Code à la demande (facultatif)

---
# Le modèle de maturité de Richardson
| Niveau | Principe | Exemple |
|---|---|---|
| 0 | un point d'entrée, HTTP comme tuyau | `POST /api {"action": ...}` |
| 1 | des ressources | `/livres/978-2-07` |
| 2 | méthodes et codes HTTP | `POST /emprunts` puis `201` |
| 3 | **contrôles hypermédia** | la réponse annonce les actions possibles |

---
# HATEOAS avec HAL
```json
{
  "id": "E1093", "statut": "EN_COURS",
  "_links": {
    "self":      { "href": "/emprunts/E1093" },
    "prolonger": { "href": "/emprunts/E1093/prolongation", "method": "POST" },
    "rendre":    { "href": "/emprunts/E1093/retour", "method": "POST" }
  }
}
```
- Un emprunt rendu n'offre plus `prolonger` : **l'absence du lien** dit que l'action est impossible
- Pagination : `first`, `prev`, `next`, `last`

---
# Erreurs : Problem Details (RFC 9457)
```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "prolongation impossible : déjà prolongé une fois",
  "instance": "/emprunts/E1093/prolongation"
}
```
Type de contenu `application/problem+json`. Jamais de pile d'appels dans une 500.

---
# Choisir le code
| Situation | Code |
|---|---|
| corps ou paramètre invalide | 400 |
| ressource inexistante | 404 |
| aucun format acceptable (`Accept`) | 406 |
| action incompatible avec l'état | 409 |
| `Content-Type` non pris en charge | 415 |
| règle métier non respectée | 422 |
| dépendance indisponible | 503 + `Retry-After` |

---
# REST et SOAP
| | REST | SOAP |
|---|---|---|
| Nature | style d'architecture | protocole normalisé W3C |
| Orientation | ressources | opérations |
| Format | libre, JSON | XML, enveloppe |
| Contrat | facultatif (OpenAPI) | WSDL obligatoire |
| HTTP | méthodes, codes, cache | presque toujours POST |
| Terrain | web, mobile, microservices | banques, assurances, existant |

---
# REST : forces et faiblesses
<!-- deux -->
**Forces**

- interopérabilité maximale
- outillage universel
- cache HTTP
- sans état : réparti facilement

|||

**Faiblesses**

- couplage temporel
- JSON verbeux, HTTP/1.1
- pas de poussée serveur
- sur- ou sous-récupération

---
# Outils du TP1
- **Fastify** : routes, validation par JSON Schema, `setErrorHandler`, `setNotFoundHandler`, `inject`
- **Postman** : collection, variable `{{base}}`, onglet Tests (`pm.test`), Collection Runner
- **curl** : `curl -i`, `curl -v` ; sous PowerShell, `curl.exe`
- Bruno si Postman est indisponible

---
# TP1 - API REST de niveau 3
<!-- section -->
13h15-15h30 : fiche TP1, squelette `tp1-rest/`, 11 critères de réussite, livrables dont `USAGE-IA.md`

---
# Partie 3 - Programmation réactive
<!-- section -->
Observer, Observables, opérateurs, back-pressure

---
# Du patron Observer aux Observables
<!-- deux -->
**Observer (GoF, 1994)**

- un sujet notifie ses observateurs
- pas de fin ni d'erreur
- pas de composition
- fuites si l'on oublie de se désabonner

|||

**Observable (RxJS)**

- `next`, `error`, `complete`
- abonnement et annulation
- **opérateurs** composables
- paresseux : rien avant l'abonnement

---
# Un Observable
```typescript
const releves$ = new Observable<number>((abonne) => {
  abonne.next(18);
  const t = setTimeout(() => { abonne.next(24); abonne.complete(); }, 1000);
  return () => clearTimeout(t);          // nettoyage
});
const abo = releves$.subscribe({
  next: (v) => console.log(v), complete: () => console.log('fini'),
});
abo.unsubscribe();                       // annulation
```

---
# Froid, chaud, Subjects
| Type | Ce que reçoit un nouvel abonné |
|---|---|
| Observable froid | sa propre exécution, depuis le début |
| `Subject` | les valeurs émises après son arrivée |
| `BehaviorSubject` | la dernière valeur, puis la suite |
| `ReplaySubject(n)` | les n dernières, puis la suite |

---
# Opérateurs
```text
source :          --1--2--3--4--|
map(x => x*10) :  --10-20-30-40-|
filter(pair) :    -----2-----4--|
take(2) :         --1--2|
```
| Famille | Exemples |
|---|---|
| transformation | `map`, `scan`, `reduce`, `bufferCount` |
| filtrage | `filter`, `take`, `debounceTime`, `sampleTime` |
| aplatissement | `mergeMap`, `concatMap`, `switchMap`, `exhaustMap` |
| combinaison | `merge`, `combineLatest`, `forkJoin` |
| robustesse | `timeout`, `retry`, `catchError` |

---
# Les quatre aplatissements
| Opérateur | Nouveau flux interne pendant le précédent | Usage |
|---|---|---|
| `mergeMap` | en parallèle | messages indépendants |
| `concatMap` | à la suite, dans l'ordre | écritures ordonnées |
| `switchMap` | annule le précédent | recherche à la frappe |
| `exhaustMap` | ignoré | double clic sur valider |

---
# La back-pressure
- Producteur plus rapide que le consommateur : la mémoire tampon gonfle
- **Push** (Observables, événements) ou **pull** (itérateurs, générateurs)
- Reactive Streams : `request(n)`, sans perte
- RxJS : stratégies avec **perte** (`sampleTime`, `throttleTime`) ou **tampon** (`bufferTime`)
- Sans perte en Node.js : **flux Node** (`write()` renvoie `false`, `'drain'`, `Readable.from`) et contrôle de flux TCP, HTTP/2

---
# Réactif et orienté objet
| | Orienté objet | Réactif |
|---|---|---|
| Unité | objet et état | flux et transformations |
| Contrôle | l'appelant appelle et attend | la source émet, le pipeline réagit |
| Temps | à part (callbacks, verrous) | opérateurs : délais, fenêtres, annulation |
| Erreurs | exceptions | valeur `error` dans le flux |

Programmation réactive (un style) et système réactif (Manifeste réactif) sont deux choses différentes.

---
# Exercice RxJS (15 min)
1. Les dix premiers carrés à partir de `interval(200)`
2. Somme cumulée, puis somme finale de `[3, 8, 1, 9, 4, 7]`
3. Trois appels lents (300, 100, 200 ms) : `forkJoin` puis `concat`, mesurez
4. `Subject` puis `ReplaySubject(2)` avec un abonné tardif
5. Vérifiez que le nettoyage s'exécute avec `take(1)`

---
# Bilan du jour 1
- Le choix d'un modèle engage couplage, pannes, performance, évolutivité
- REST de niveau 3 : le serveur annonce les transitions, les erreurs sont normalisées
- Les Observables traitent des flux de valeurs asynchrones, annulables et composables
- Demain : appliquer le réactif à REST, versions d'API, gRPC, WebSocket
