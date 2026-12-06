---
titre: TP1 - API REST de niveau 3
sous_titre: Ressources, méthodes, hypermédia HAL et erreurs normalisées
entete: TP1 - API REST de niveau 3
public: apprenant
sommaire: non
meta: Jour 1 après-midi - durée 2 h 15 - individuel ou binôme
---

# Objectifs

- Implémenter une API REST qui atteint le **niveau 3** du modèle de Richardson (contrôles hypermédia au format HAL).
- Choisir le **bon code de statut** et renvoyer les erreurs au format **Problem Details** (RFC 9457).
- Vérifier le comportement de l'API avec une **collection Postman** et ses tests automatiques.

Notions mobilisées : cours jour 1, parties 2.1 à 2.5 et 2.8.

# Contexte

Une boutique en ligne expose ses commandes à d'autres services. Une commande passe par les statuts suivants :

| Statut courant | Actions possibles | Statut obtenu |
|---|---|---|
| `CREEE` | paiement ; annulation | `PAYEE` ; `ANNULEE` |
| `PAYEE` | expédition ; annulation | `EXPEDIEE` ; `ANNULEE` |
| `EXPEDIEE` | aucune | |
| `ANNULEE` | aucune | |

Les données sont fournies par `commun/donnees.ts` : un dépôt en mémoire de 25 commandes numérotées `C00001` à `C00025`, identiques à chaque démarrage. Les montants sont en centimes. Ne modifiez pas ce fichier.

# Fichiers fournis

```text
commun/donnees.ts           dépôt en mémoire : lister, trouver, ajouter, changerStatut ; total(commande)
commun/lancement.ts         estPointEntree() : démarrage du serveur quand le fichier est lancé directement
tp1-rest/src/serveur.ts     squelette : construireServeur(), representer()
tp1-rest/src/probleme.ts    squelette : probleme()
```

Démarrage : `$ npx tsx tp1-rest/src/serveur.ts` (port 3000, modifiable par la variable `PORT`). Le serveur ne se recharge pas tout seul : arrêtez-le (Ctrl+C) et relancez-le après chaque modification, ou utilisez `npx tsx watch tp1-rest/src/serveur.ts`.

# Travail demandé

## Etape 1 - Point d'entrée et lecture d'une commande (25 min)

1. `GET /` renvoie un document HAL dont les liens permettent de découvrir l'API : la collection des commandes (URI gabarit avec les paramètres `page` et `taille`) et l'action de création.
2. `GET /commandes/:id` renvoie la représentation HAL de la commande : tous ses champs, son `total` en centimes et un objet `_links`.
3. `_links` contient toujours `self` et `collection`, et **seulement** les actions permises par le statut courant (tableau du contexte), avec leur URI et leur méthode.

## Etape 2 - Erreurs normalisées (25 min)

1. Implémentez `probleme()` : corps conforme à la RFC 9457 (`type`, `title`, `status`, `detail`, `instance`, champs supplémentaires éventuels), type de contenu `application/problem+json`.
2. Une commande inexistante donne `404` au format Problem Details.
3. **Toute** erreur produite par le serveur sort au même format : erreur de validation, route inconnue, type de contenu non pris en charge, erreur interne. Une erreur 500 ne doit révéler aucun détail technique.

## Etape 3 - Collection paginée (25 min)

`GET /commandes?page=&taille=` :

- `page` : entier à partir de 1, par défaut 1 ; `taille` : entier de 1 à 50, par défaut 10 ;
- commandes de la page dans `_embedded.commandes` (même représentation qu'à l'étape 1) ;
- objet `page` : `numero`, `taille`, `totalElements`, `totalPages` ;
- liens `self`, `first`, `last`, et `prev` / `next` **uniquement** s'ils existent ;
- paramètre invalide : `400` ; page au-delà de la dernière : `404`.

## Etape 4 - Création et transitions (30 min)

1. `POST /commandes` avec un corps JSON `{ "client": "...", "lignes": [ { "produit", "quantite", "prixUnitaire" } ] }` crée une commande au statut `CREEE`. Réponse `201`, en-tête `Location`, représentation HAL de la commande créée.
2. Le corps est validé : client non vide, au moins une ligne, quantité entière supérieure ou égale à 1, prix entier positif ou nul, aucun champ inconnu. Corps invalide : `400`. Corps qui n'est pas du JSON (`Content-Type: text/plain` par exemple) : `415`.
3. `POST /commandes/:id/paiement`, `/expedition` et `/annulation` appliquent la transition. Transition interdite : `409`, avec dans le corps le statut courant et la liste des actions possibles.

## Etape 5 - Collection Postman (30 min)

Créez une collection `TP1` avec une variable `base` (`http://localhost:3000`) et au moins **dix requêtes avec tests**, couvrant : la racine, la pagination (au moins deux pages, en suivant le lien `next` reçu plutôt qu'en écrivant l'URI à la main), une lecture par statut, les erreurs 400, 404, 409 et 415, une création, puis le parcours complet d'une commande créée, en suivant uniquement les liens fournis par les réponses. Exportez la collection au format JSON dans le dossier du TP.

# Critères de réussite

Votre serveur démarré, chacun de ces comportements doit être observable (avec Postman ou curl) :

| N° | Requête | Résultat attendu |
|---|---|---|
| 1 | `GET /` | `200`, un objet `_links` |
| 2 | `GET /commandes` | `200`, 10 commandes, `totalPages` = 3, lien `next`, pas de lien `prev` |
| 3 | `GET /commandes?page=3` | 5 commandes, lien `prev`, pas de lien `next` |
| 4 | `GET /commandes?taille=0` | `400`, `Content-Type: application/problem+json` |
| 5 | `GET /commandes/C99999` | `404` au format Problem Details |
| 6 | `GET /commandes/C00001` (statut `PAYEE`) | liens `expedition` et `annulation`, pas de lien `paiement` |
| 7 | `GET /commandes/C00003` (statut `ANNULEE`) | seulement `self` et `collection` |
| 8 | `POST /commandes` avec une ligne de 2 souris à 1990 | `201`, `Location: /commandes/C00026`, `total` = 3980 (sur un serveur fraîchement démarré) |
| 9 | `POST /commandes` avec `"lignes": []` | `400` |
| 10 | `POST /commandes` avec `Content-Type: text/plain` | `415` au format Problem Details |
| 11 | paiement puis expédition de `C00026`, puis annulation | `200`, `200`, puis `409` avec la liste des actions possibles (vide) |

Commandes curl utiles :

```text
$ curl -i http://localhost:3000/commandes/C00001
$ curl -i -X POST http://localhost:3000/commandes -H "Content-Type: application/json" -d "{\"client\":\"zoe\",\"lignes\":[{\"produit\":\"Souris\",\"quantite\":2,\"prixUnitaire\":1990}]}"
$ curl -i -X POST http://localhost:3000/commandes -H "Content-Type: text/plain" -d "bonjour"
```

(Sous PowerShell, utilisez `curl.exe` au lieu de `curl`, qui y désigne une autre commande.)

# Livrables

Dans le dossier `tp1-rest/` :

- le code (`src/serveur.ts`, `src/probleme.ts`) ;
- l'export de la collection Postman (`TP1.postman_collection.json`) ;
- `REPONSES.md` : réponses courtes aux questions ci-dessous ;
- `USAGE-IA.md` selon le modèle de la fiche de prérequis.

# Questions (REPONSES.md)

1. A quel niveau du modèle de Richardson se situerait votre API sans les liens ? Qu'apportent concrètement les liens à un client ?
2. Pourquoi `POST /commandes/:id/paiement` plutôt que `PATCH /commandes/:id` avec `{ "statut": "PAYEE" }` ? Donnez un avantage et un inconvénient de chaque choix.
3. Votre API renvoie-t-elle `400` ou `422` pour une quantité négative ? Justifiez à partir de la RFC 9110.
4. `POST /commandes` n'est pas idempotent. Que risque un client qui relance sa requête après une coupure réseau ? Proposez un mécanisme pour s'en protéger.

# Pour aller plus loin

- Ajoutez un en-tête `ETag` aux représentations et exigez `If-Match` sur les transitions (réponse `412` si la commande a changé entre-temps).
- Servez les représentations avec le type `application/hal+json`.
- Répondez `405` avec un en-tête `Allow` pour une méthode non prise en charge sur une URI existante.
