---
titre: Corrigé TP1 - API REST de niveau 3
sous_titre: Solution de référence testée, réponses aux questions, erreurs fréquentes
entete: Corrigé TP1
public: formateur
sommaire: non
meta: Document formateur - ne pas distribuer
---

# Résultat de la solution de référence

Contrôle automatique `npx tsx tp1-rest/verifier.ts` : **9 contrôles sur 9** réussis (Node.js 22.23, 24.23 et 26.14). Les 11 critères de la fiche y sont couverts (les critères 1 à 11 se répartissent sur les contrôles C1 à C9).

# Points clés de la solution

- **`representer()`** est la seule fonction qui construit une représentation : la règle « liens selon le statut » est donc à un seul endroit (table `ACTIONS`). Les apprenants qui écrivent les liens dans chaque route finissent par avoir des incohérences.
- **Erreurs** : un seul `setErrorHandler` et un `setNotFoundHandler`. La propriété `err.validation` distingue les erreurs de JSON Schema (400). Pour une 500, le corps ne contient pas `err.message`.
- **415** : Fastify accepte `text/plain` par défaut et le passe à la validation, ce qui donne un 400. Il faut retirer ce type (`app.removeContentTypeParser('text/plain')`) pour que Fastify renvoie lui-même une erreur `FST_ERR_CTP_INVALID_MEDIA_TYPE` de code 415, ensuite mise en forme par le gestionnaire d'erreurs. C'est le piège principal du TP : le cours signale que Fastify lit `text/plain` par défaut ; laissez chercher 10 minutes avant d'orienter vers la documentation des ContentTypeParser.
- **Pagination** : `default` dans le schéma de la requête ; `page` au-delà de la dernière donne 404 ; `prev` et `next` absents aux bornes.
- **409** : corps Problem Details enrichi (`statut`, `actionsPossibles`), conformément à la RFC 9457 qui autorise des membres supplémentaires.
- La racine utilise une URI gabarit (`/commandes{?page,taille}` avec `templated: true`).

# Code de référence

<<< ref/tp1-rest/src/probleme.ts

<<< ref/tp1-rest/src/serveur.ts

# Exemple de collection Postman (tests attendus)

Tests typiques à trouver dans la collection d'un apprenant :

```javascript
// GET {{base}}/commandes
pm.test('200 et 3 pages', () => {
  pm.response.to.have.status(200);
  const c = pm.response.json();
  pm.expect(c.page.totalPages).to.eql(3);
  pm.expect(c._links).to.have.property('next');
  pm.expect(c._links).to.not.have.property('prev');
  pm.collectionVariables.set('suivante', c._links.next.href);
});
// requête suivante : GET {{base}}{{suivante}}
```

Le parcours complet doit **suivre les liens** : la requête de paiement utilise `{{base}}{{lienPaiement}}` alimenté par le test de la requête précédente. Une collection qui écrit `/commandes/C00026/paiement` en dur ne démontre pas HATEOAS.

# Réponses aux questions

1. **Sans les liens**, l'API est au **niveau 2** (ressources, méthodes et codes corrects). Les liens permettent au client de ne pas coder les règles de transition : il affiche le bouton « payer » si et seulement si le lien `paiement` est présent ; le serveur peut changer ses URI ou ses règles sans casser le client.
2. `POST /commandes/:id/paiement` modélise une **action métier** (avec ses effets : débit, notification) et se prête aux liens conditionnels ; inconvénient : URI d'action, moins « ressource ». `PATCH` avec `statut` est générique, mais laisse croire que l'on peut écrire n'importe quel statut et oblige le serveur à valider les transitions à partir d'un état cible. Toute réponse argumentée est acceptable.
3. La solution renvoie **400**, car la validation par JSON Schema rejette la requête comme mal formée (RFC 9110, 15.5.1 : le serveur ne peut ou ne veut pas traiter une requête perçue comme une erreur du client). **422** (RFC 9110, 15.5.21) convient quand le contenu est syntaxiquement correct mais ne peut être traité (règle métier). Les deux sont défendables pour une quantité négative ; l'important est la cohérence et la justification.
4. Une relance de `POST` après coupure peut créer **deux commandes**. Protections : clé d'idempotence envoyée par le client (en-tête `Idempotency-Key`, projet de norme IETF) et mémorisée par le serveur avec la réponse ; ou création en deux temps (`PUT /commandes/{id-choisi-par-le-client}`).

# Erreurs fréquentes

| Symptôme | Cause | Indice à donner |
|---|---|---|
| 400 au lieu de 415 | analyseur `text/plain` de Fastify | « quels types de corps Fastify sait-il lire par défaut ? » |
| erreurs 500 en `application/json` brut | le gestionnaire d'erreurs n'est pas appelé pour les routes inconnues | `setNotFoundHandler` |
| liens `prev` présents à la page 1 | condition de borne | tester page 1 et page 3 |
| `Location` absent ou absolu incohérent | oubli de l'en-tête | relire la RFC 9110, 201 Created |
| `total` faux sur une création | prix et quantité inversés, ou montant décimal | rappeler les centimes |
| serveur qui ne prend pas les modifications | pas de relance du processus | `npx tsx watch` |

# Grille d'observation formative (non notée)

| Critère | Acquis | En cours | Non acquis |
|---|---|---|---|
| Liens HAL conditionnés par l'état, `self` et `collection` toujours présents | | | |
| Codes de statut justes (201, 400, 404, 409, 415) | | | |
| Erreurs uniformes au format RFC 9457, rien de technique dans une 500 | | | |
| Pagination avec liens aux bornes correctes | | | |
| Collection Postman qui suit les liens et contient des tests | | | |
| Réponses argumentées aux questions | | | |
| `USAGE-IA.md` présent et sincère | | | |
