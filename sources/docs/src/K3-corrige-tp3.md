---
titre: Corrigé TP3 - Gestion des versions d'API
sous_titre: Solution de référence testée, valeurs des en-têtes, réponses aux questions
entete: Corrigé TP3
public: formateur
sommaire: non
meta: Document formateur - ne pas distribuer
---

# Résultat de la solution de référence

`npx tsx tp3-versions/verifier.ts` : **6 contrôles sur 6**. `npx tsx tp3-versions/comparer.ts` (serveur démarré) : « 25 commandes identiques sur 25 » et l'avertissement « v1 dépréciée, retrait prévu le Wed, 30 Jun 2027 23:59:59 GMT ».

# Valeurs attendues des en-têtes

| En-tête | Valeur | Vérification |
|---|---|---|
| `Deprecation` | `@1796083200` | `new Date(1796083200 * 1000).toISOString()` donne `2026-12-01T00:00:00.000Z` |
| `Sunset` | `Wed, 30 Jun 2027 23:59:59 GMT` | le 30 juin 2027 est bien un mercredi (vérifié par `toUTCString()`) |
| `Link` | `</v2/commandes/C00001>; rel="successor-version"` | relation définie par la RFC 5829 |
| `Vary` | `Accept` | sur `/commandes/:id` |

Piège observé pendant la préparation : la valeur `@1764547200`, obtenue par erreur, correspond au 1er décembre **2025**. C'est l'occasion de rappeler la vérification dans l'autre sens demandée par la fiche.

# Points clés de la solution

- Deux fonctions de **représentation** (`versionV1`, `versionV2`) sur le même dépôt : une seule logique métier.
- `versionV2` convertit les centimes en texte décimal avec `(centimes / 100).toFixed(2)` : sûr ici car les montants sont des entiers de centimes de taille raisonnable.
- Côté client, `depuisV2` convertit le texte en centimes **sans** passer par un nombre à virgule (découpage de la chaîne).
- Négociation : test de `TYPE_V2` en premier ; v1 par défaut pour `application/json`, `*/*` ou absence d'`Accept` ; sinon 406.

# Code de référence

<<< ref/tp3-versions/src/serveur.ts

<<< ref/tp3-versions/src/client.ts

<<< ref/tp3-versions/comparer.ts

# Réponses aux questions

1. **Cassants** : `client` devenu objet, `lignes` renommé `articles`, `prixUnitaire` et `total` devenus objets. **Compatible** : aucun des quatre tel quel. On aurait pu rester compatible en **ajoutant** des champs (`totalDecimal: { montant, devise }`, `articles` en plus de `lignes`) sans retirer les anciens, quitte à les déprécier ensuite (motif « expand and contract »).
2. **URI** : très visible, test direct dans un navigateur, mise en cache simple (URI différentes). **Type de média** : URI stable, plus conforme à HTTP, mais invisible dans la barre d'adresse, test qui exige un outil capable d'envoyer `Accept`, et cache qui dépend de `Vary: Accept` (certains intermédiaires le gèrent mal).
3. Pour **ne pas casser** les clients existants qui n'envoient pas d'en-tête `Accept` précis. On ne pourrait changer le défaut qu'après la date de retrait de la v1, en ayant vérifié par les journaux qu'aucun client ne dépend plus du défaut.
4. Nombre d'appels v1 par jour et par client (identifiant ou clé d'API), tendance, liste des clients restants, date de dernier appel, taux d'erreur après bascule ; alerte quand un client inconnu appelle encore la v1 à l'approche de la date.

# Erreurs fréquentes

| Symptôme | Cause |
|---|---|
| `Deprecation` au format date HTTP | confusion avec `Sunset` : la RFC 9745 impose `@` + secondes |
| horodatage en millisecondes | `Date.UTC(...)` non divisé par 1000 |
| comparaison v1 et v2 qui échoue sur quelques commandes | `Number("279.50") * 100` donne parfois un flottant non entier |
| v2 servie à un client qui envoie `*/*` | ordre des tests de la négociation |
| absence de `Vary` | oubli |

# Grille d'observation formative (non notée)

| Critère | Acquis | En cours | Non acquis |
|---|---|---|---|
| Deux contrats exacts, servis par l'URI | | | |
| Négociation par `Accept`, défaut v1, 406, `Vary` | | | |
| En-têtes de dépréciation exacts et vérifiés | | | |
| Adaptateurs client, conversion décimale sûre, comparaison 25 sur 25 | | | |
| `USAGE-IA.md` | | | |
