---
titre: TP3 - Gestion des versions d'API
sous_titre: Deux contrats servis côte à côte, dépréciation annoncée, client multiversion
entete: TP3 - Versions d'API
public: apprenant
sommaire: non
meta: Jour 2 matin - durée 45 min - individuel ou binôme
---

# Objectifs

- Servir **deux versions** d'un contrat d'API en même temps, par l'URI et par négociation de contenu.
- Annoncer la **dépréciation** de l'ancienne version avec les en-têtes normalisés.
- Ecrire un client qui consomme **les deux versions** et les ramène à un même modèle interne.

Notions mobilisées : cours jour 2, partie 4.3.

# Contexte

La v1 de l'API commandes est le contrat du TP1 : montants entiers en centimes. Les partenaires internationaux demandent un contrat explicite sur la devise. L'équipe publie une **v2**, avec un changement **cassant**. La v1 doit continuer de fonctionner jusqu'à son retrait. Vous pouvez reprendre votre code des TP1 (pour la v1, de façon synchrone) et TP2 (pour la v2, de façon réactive).

### Contrat v1

Identique à la commande du TP1, sans les liens : `id`, `client` (texte), `lignes` (`produit`, `quantite`, `prixUnitaire` en centimes), `statut`, `creeLe`, `total` (entier, centimes).

### Contrat v2

| Champ | Type | Changement par rapport à la v1 |
|---|---|---|
| `id` | texte | inchangé |
| `client` | objet `{ "id": texte }` | était un texte |
| `articles` | liste de `{ produit, quantite, prixUnitaire }` | remplace `lignes` |
| `articles[].prixUnitaire` | objet `{ "montant": "19.90", "devise": "EUR" }` | était un entier en centimes |
| `statut`, `creeLe` | inchangés | |
| `total` | objet `{ "montant": "279.50", "devise": "EUR" }` | était un entier en centimes |

`montant` est un **texte** avec exactement deux décimales.

### Politique de cycle de vie

- La v1 est **dépréciée depuis le 1er décembre 2026 à 0 h UTC**.
- Elle sera **retirée le 30 juin 2027 à 23 h 59 min 59 s GMT**.
- Les réponses v1 indiquent la version qui lui succède.

# Fichiers fournis

```text
tp3-versions/src/serveur.ts   squelette : TYPE_V1, TYPE_V2, versionV1(), versionV2(), construireServeur()
tp3-versions/src/client.ts    squelette : depuisV1(), depuisV2(), lireCommande()
```

Types de média : `application/vnd.boutique.commande.v1+json` et `application/vnd.boutique.commande.v2+json` (constantes `TYPE_V1` et `TYPE_V2`).

# Travail demandé

## Etape 1 - Versionnement par l'URI (15 min)

1. `GET /v1/commandes/:id` renvoie le contrat v1 avec le type `TYPE_V1`.
2. `GET /v2/commandes/:id` renvoie le contrat v2 avec le type `TYPE_V2`. Implémentez-le de façon réactive (Observable converti en réponse).
3. Les réponses v1 portent les en-têtes `Deprecation`, `Sunset` et `Link` (relation `successor-version`) conformes à la politique ci-dessus. Calculez les valeurs vous-même et vérifiez-les dans l'autre sens.
4. Commande inconnue : `404` au format Problem Details, quelle que soit la version.

## Etape 2 - Versionnement par négociation de contenu (15 min)

`GET /commandes/:id` (URI sans version) choisit la version selon l'en-tête `Accept` :

| `Accept` reçu | Réponse |
|---|---|
| contient `TYPE_V2` | contrat v2 |
| contient `TYPE_V1`, `application/json` ou `*/*`, ou en-tête absent | contrat v1, avec les en-têtes de dépréciation |
| autre chose (`application/xml`...) | `406` au format Problem Details, listant les types servis |

La réponse doit permettre à un cache de distinguer les versions.

## Etape 3 - Client multiversion (15 min)

1. `depuisV1(json)` et `depuisV2(json)` convertissent une représentation vers le modèle interne `CommandeInterne` (`id`, `client`, `statut`, `totalCentimes`). Attention à la conversion des montants décimaux (cours, encadré « Montants décimaux »).
2. `lireCommande(base, id, version)` appelle `/v1` ou `/v2`, convertit la réponse et renvoie un avertissement lisible (texte contenant la date de retrait) si la réponse signale une dépréciation, sinon `null`.
3. Ecrivez un petit script `comparer.ts` qui vérifie, pour les 25 commandes, que les deux versions donnent un modèle interne identique, et affiche le nombre de commandes identiques.

# Critères de réussite

| N° | Observation | Résultat attendu |
|---|---|---|
| 1 | `curl -i http://localhost:3000/v1/commandes/C00001` | `total` = 27950 ; en-têtes `Deprecation`, `Sunset`, `Link` présents |
| 2 | `curl -i http://localhost:3000/v2/commandes/C00001` | `total` = `{"montant":"279.50","devise":"EUR"}`, champ `articles`, pas de `lignes`, pas d'en-tête `Deprecation` |
| 3 | `GET /commandes/C00001` avec `Accept: application/vnd.boutique.commande.v2+json` | contrat v2, `Content-Type` v2, en-tête `Vary: Accept` |
| 4 | `GET /commandes/C00001` avec `Accept: application/json` | contrat v1 |
| 5 | `GET /commandes/C00001` avec `Accept: application/xml` | `406` |
| 6 | `npx tsx tp3-versions/comparer.ts` | 25 commandes identiques sur 25 |
| 7 | valeur de `Deprecation` reconvertie en date | 2026-12-01T00:00:00.000Z |

Exemple : `$ curl -i -H "Accept: application/vnd.boutique.commande.v2+json" http://localhost:3000/commandes/C00001`

# Livrables

Dans `tp3-versions/` : le code et `comparer.ts` ; `REPONSES.md` ; `USAGE-IA.md`.

# Questions (REPONSES.md)

1. Classez les changements de la v2 en compatibles et cassants. Lequel aurait pu être évité en restant compatible, et comment ?
2. Comparez les deux stratégies implémentées (URI, type de média) sur trois critères : visibilité, mise en cache, facilité de test avec un navigateur.
3. Pourquoi la v1 reste-t-elle la version par défaut de `GET /commandes/:id` ? Quand pourrait-on changer ce défaut ?
4. Quelles informations un tableau de bord d'exploitation devrait-il suivre avant la date de retrait de la v1 ?
