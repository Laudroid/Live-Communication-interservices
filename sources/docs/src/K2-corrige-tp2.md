---
titre: Corrigé TP2 - API REST réactive
sous_titre: Solution de référence testée, mesures, réponses aux questions, erreurs fréquentes
entete: Corrigé TP2
public: formateur
sommaire: non
meta: Document formateur - ne pas distribuer
---

# Résultat de la solution de référence

`npx tsx tp2-reactif/verifier.ts` : **7 contrôles sur 7** réussis. Valeurs mesurées sur le poste de préparation (Linux, Node.js 24.23, une exécution par mesure ; elles varient d'une machine à l'autre) :

| Mesure | Valeur observée | Commentaire |
|---|---|---|
| synthèse de `C00002`, appels en parallèle | 202 à 203 ms | séquentiel théorique : 3 x 120 + 200 = 560 ms |
| synthèse, livraison lente (2 s) | 1 004 à 1 008 ms | théorique : 3 x 300 + 2 x 50 = 1 000 ms |
| panne de livraison | 3 appels livraison | 1 appel + 2 relances |
| flux 200 000, client en pause 1 s | 12 359 à 12 977 lignes produites | tampons TCP de la boucle locale ; dépend du système |
| flux 100 000 lu à 50 Ko/s par curl | 12 977 lignes produites, sans augmentation pendant 8 s | idem |
| client `take(50)` sur un flux de 200 000 | 12 668 lignes produites avant annulation | idem |
| total des 50 premières commandes `PAYEE` | 1 814 240 centimes | vérifié en recalculant avec `fabriquerCommande` |
| contre-exemple poussé, 50 000 lignes | tampon maximal 10,7 Mo | la réponse entière est en mémoire |

# Points clés de la solution

- **`defer(() => appel())`** : la promesse n'est créée qu'à l'abonnement, donc chaque `retry` relance réellement l'appel. Avec `from(appel())`, la promesse est créée une fois et `retry` se réabonne à une promesse déjà rejetée : aucune nouvelle requête (le compteur `appels.livraison` reste à 1, ce qui se voit dans `/diagnostic`).
- Ordre des opérateurs : `timeout` **avant** `retry` (chaque tentative a son propre délai), `catchError` **en dernier** (repli après épuisement des relances).
- `forkJoin` imbriqué : un `forkJoin` des stocks (tableau) dans un `forkJoin` objet avec la livraison. `firstValueFrom` convertit en promesse pour Fastify.
- **Flux** : `Readable.from(generateur())` passé à `reply.send()`. Le bloc `finally` du générateur s'exécute quand le client coupe (Fastify détruit le flux, ce qui appelle `return()` sur le générateur).
- **Contre-exemple** : `reply.hijack()` puis écriture directe dans `reply.raw` ; `from(tableau)` émet tout de façon synchrone.
- **Client** : `new Observable` avec `AbortController` dans la fonction de nettoyage ; `for await` sur `rep.body` ; reconstitution des lignes avec un reste ; arrêt de la boucle si l'abonné est fermé. `take(n)` provoque le nettoyage, donc `abort()`.

# Code de référence

<<< ref/tp2-reactif/src/serveur.ts

<<< ref/tp2-reactif/src/client.ts

# Réponses aux questions

1. Une source créée **avant** l'abonnement (promesse déjà lancée) n'est exécutée qu'une fois ; se réabonner rejoue son résultat, pas l'appel. `defer` crée une source froide qui relance l'appel à chaque abonnement. Preuve observable : `appels.livraison` vaut 3 avec `defer`, 1 sans.
2. **`switchMap`** : à chaque nouvelle demande, il annule le calcul précédent et ne garde que le plus récent.
3. Le contre-exemple garde en mémoire toute la réponse non encore envoyée au client : plus de 10 Mo pour 50 000 lignes dans la mesure de préparation, donc de l'ordre de 500 Mo pour 50 clients lents, sans limite si `N` grandit. Le flux tiré plafonne à quelques milliers de lignes par client (celles qui remplissent les tampons), quel que soit `N`.
4. « Estimer la livraison » est une **lecture** sans effet de bord : relancer est sans risque. « Débiter la carte » a un effet : une relance après une réponse perdue peut **débiter deux fois**. Il faut une clé d'idempotence ou une vérification de l'état avant relance.

# Erreurs fréquentes

| Symptôme | Cause |
|---|---|
| durée de synthèse de 560 ms | appels enchaînés (`concatMap`, `await` en boucle) |
| relances sans effet | `from(promesse)` au lieu de `defer` |
| `dureeMs` de 3 s en panne lente | `timeout` placé après `retry`, ou absent |
| `produites` atteint `N` immédiatement | tableau construit en entier puis envoyé, ou génération dans un `for` avec `write` sans attendre `drain` |
| `interrompu` reste `false` | pas de `try/finally` dans le générateur |
| le client ne s'arrête pas | `abort()` absent de la fonction de nettoyage, ou boucle `for await` qui continue après `abonne.closed` |
| caractères accentués cassés | `TextDecoder` sans `{ stream: true }` |

# Grille d'observation formative (non notée)

| Critère | Acquis | En cours | Non acquis |
|---|---|---|---|
| Appels en parallèle, durée proche du plus lent | | | |
| `timeout`, `retry`, `catchError` dans le bon ordre, relances effectives | | | |
| Flux tiré, production plafonnée, arrêt à la coupure | | | |
| Mesure et interprétation du contre-exemple | | | |
| Client réactif annulable | | | |
| Calculs et mesures consignés dans `REPONSES.md` | | | |
| `USAGE-IA.md` | | | |
