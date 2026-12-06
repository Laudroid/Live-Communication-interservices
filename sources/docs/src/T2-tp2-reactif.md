---
titre: TP2 - API REST réactive
sous_titre: Composition non bloquante, flux NDJSON avec back-pressure, client réactif
entete: TP2 - API REST réactive
public: apprenant
sommaire: non
meta: Jour 2 matin - durée 1 h 30 - individuel ou binôme
---

# Objectifs

- Composer plusieurs appels distants **en parallèle** avec RxJS, avec délai maximal, relances et repli.
- Produire une réponse **en flux** (NDJSON) dont la production suit le rythme du client (**back-pressure**), et mesurer la différence avec une production poussée.
- Ecrire un **client réactif** qui transforme la réponse en Observable et **annule** la requête quand il a ce qu'il veut.

Notions mobilisées : cours jour 1 partie 3 (Observables, opérateurs, back-pressure) ; cours jour 2 parties 4.1 et 4.2.

# Contexte

L'API commandes du TP1 doit maintenant :

- fournir une **synthèse** d'une commande, qui agrège la disponibilité en stock de chaque produit (service « stock ») et la date de livraison estimée (service « livraison ») ;
- permettre l'**export** de très nombreuses commandes sans les charger toutes en mémoire.

Les deux services amont sont simulés par `commun/services-amont.ts` : `consulterStock(produit)` répond en 120 ms et `estimerLivraison(commandeId)` en 200 ms. Des pannes peuvent être simulées : service en erreur, ou livraison qui met 2 secondes à répondre. Ne modifiez pas ce fichier.

# Fichiers fournis

```text
commun/donnees.ts            dépôt ; fabriquerCommande(n) fabrique la commande n pour tout n >= 1
commun/services-amont.ts     consulterStock, estimerLivraison, pannes, appels (compteurs d'appels)
tp2-reactif/src/serveur.ts   squelette ; routes fournies : GET /diagnostic, POST /pannes/:nom?active=true|false
tp2-reactif/src/client.ts    squelette : fluxCommandes(), totalPremieresPayees()
```

`GET /diagnostic` affiche les compteurs `mesures` (que votre code doit tenir à jour), l'état des pannes et le nombre d'appels reçus par chaque service amont.

# Travail demandé

## Partie A - Synthèse composée (35 min)

`GET /commandes/:id/synthese` renvoie :

```json
{
  "commande": { "id": "C00002", "statut": "EXPEDIEE", "total": 92650 },
  "stocks": [ { "produit": "...", "disponible": 0 } ],
  "livraison": { "commandeId": "C00002", "dateEstimee": "..." },
  "degrade": false,
  "dureeMs": 0
}
```

Exigences :

1. Les appels amont (un appel stock par ligne de commande, un appel livraison) sont **tous lancés en parallèle** et composés avec RxJS.
2. Chaque appel amont est protégé : **délai maximal de 300 ms**, **2 relances** espacées de **50 ms**, puis **valeur de repli `null`** à la place du résultat.
3. `degrade` vaut `true` si au moins un résultat est `null`. La réponse reste un `200`.
4. `dureeMs` est la durée de traitement mesurée côté serveur, en millisecondes entières.
5. Commande inconnue : `404` au format Problem Details.

Avant de coder, calculez dans `REPONSES.md` : la durée attendue pour `C00002` (3 lignes) si les appels étaient enchaînés, puis en parallèle ; la durée maximale théorique d'un appel protégé qui n'aboutit jamais.

## Partie B - Flux NDJSON tiré par le client (25 min)

1. `GET /commandes/flux?nombre=N` renvoie les commandes `fabriquerCommande(1)` à `fabriquerCommande(N)`, une par ligne, au format NDJSON (`application/x-ndjson`). `N` vaut 1 000 par défaut.
2. La production est **tirée** par la consommation : aucune commande n'est fabriquée tant que le flux n'a pas de place pour l'envoyer.
3. `mesures.produites` compte les commandes fabriquées pour le flux en cours ; `mesures.termine` passe à `true` à la fin normale ; `mesures.interrompu` passe à `true` si le client coupe avant la fin, et la production s'arrête alors.

## Partie B' - Contre-exemple poussé (10 min)

`GET /commandes/flux-naif?nombre=N` produit les mêmes lignes à partir d'un Observable qui les **pousse** et les écrit dans la réponse **sans tenir compte** de la valeur renvoyée par `write()`. Relevez dans `mesures.maxTamponNaif` la taille maximale atteinte par le tampon d'écriture de la réponse (propriété `writableLength` du flux de réponse Node.js, accessible par `reply.raw`). Il s'agit d'une expérience : ce code ne doit pas être réutilisé.

## Partie C - Client réactif (20 min, peut être passée si le temps manque)

1. `fluxCommandes(url)` renvoie un Observable qui émet une commande par ligne du flux. Se désabonner doit **interrompre la requête HTTP**.
2. `totalPremieresPayees(url, n)` émet une seule valeur : le total en centimes des `n` premières commandes au statut `PAYEE` du flux, puis se termine.
3. Lancez `$ npx tsx tp2-reactif/src/client.ts` (serveur démarré) et vérifiez avec `/diagnostic` que le serveur a cessé de produire.

# Critères de réussite

| N° | Observation | Résultat attendu |
|---|---|---|
| 1 | `GET /commandes/C00002/synthese` | 3 stocks, `degrade: false`, `dureeMs` inférieur à 350 |
| 2 | `POST /pannes/livraison?active=true`, puis synthèse de `C00001` | `200`, `livraison: null`, `degrade: true` ; `/diagnostic` montre 3 appels livraison de plus |
| 3 | `POST /pannes/livraisonLente?active=true` (et `livraison` remise à `false`), puis synthèse | `livraison: null`, `dureeMs` proche de votre calcul de durée maximale |
| 4 | `curl -s "http://localhost:3000/commandes/flux?nombre=1000"` | 1 000 lignes JSON ; `/diagnostic` : `produites` = 1000, `termine: true` |
| 5 | flux de 100 000 commandes lu lentement (commande ci-dessous), `/diagnostic` consulté plusieurs fois pendant la lecture | `produites` reste très inférieur à 100 000 et cesse d'augmenter |
| 6 | même flux, interrompu par Ctrl+C | `/diagnostic` : `interrompu: true` |
| 7 | `GET /commandes/flux-naif?nombre=50000` | `maxTamponNaif` de l'ordre de plusieurs mégaoctets |
| 8 | `npx tsx tp2-reactif/src/client.ts` | affiche 1814240 centimes ; `/diagnostic` : `interrompu: true` et `produites` très inférieur à 100 000 |

Lecture lente d'un flux (débit limité à 50 Ko par seconde) :

```text
$ curl -s -N --limit-rate 50k "http://localhost:3000/commandes/flux?nombre=100000" > sortie.ndjson
```

Dans un second terminal : `$ curl -s http://localhost:3000/diagnostic`. Sous PowerShell, utilisez `curl.exe` et remplacez `> sortie.ndjson` par `-o sortie.ndjson`.

La valeur exacte de `produites` pendant la lecture lente dépend des tampons réseau de votre système : notez-la, elle sera comparée en groupe.

# Livrables

Dans `tp2-reactif/` : le code ; `REPONSES.md` (calculs de la partie A, valeurs mesurées pour les critères 1, 3, 5 et 7, réponses aux questions) ; `USAGE-IA.md`.

# Questions (REPONSES.md)

1. Pourquoi l'appel amont doit-il être créé **à l'abonnement** pour que les relances relancent réellement l'appel ? Que se passe-t-il sinon ?
2. Quel opérateur d'aplatissement choisiriez-vous si la synthèse devait être recalculée à chaque nouvelle valeur d'un flux de demandes, en ne gardant que la plus récente ? Justifiez.
3. Expliquez, à partir de vos mesures des critères 5 et 7, ce que coûterait le contre-exemple poussé avec 50 clients lents simultanés.
4. Relancer un appel « estimer la livraison » est-il sans risque ? Et un appel « débiter la carte » ?
