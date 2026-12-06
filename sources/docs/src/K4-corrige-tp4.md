---
titre: Corrigé TP4 - Télémétrie gRPC
sous_titre: Solution de référence testée, calcul des moyennes, réponses aux questions
entete: Corrigé TP4
public: formateur
sommaire: non
meta: Document formateur - ne pas distribuer
---

# Résultat de la solution de référence

`npx tsx tp4-grpc/verifier.ts` : **9 contrôles sur 9**. Sur 60 mesures simulées (période 10 ms dans le contrôle), 6 alertes alternées `DEPASSEMENT` / `RETOUR_NORMAL`, la première étant un dépassement.

# Calcul du critère 4 (à vérifier avec les apprenants)

Valeurs d'horodatage 0 à 14 : 20 (x5), 30 (x5), 20 (x5). Fenêtres de 5 mesures, identifiées par l'horodatage de leur dernière mesure :

| Fin de fenêtre | Contenu | Moyenne | Au-dessus de 25 ? | Alerte |
|---|---|---|---|---|
| 4 | 20 20 20 20 20 | 20 | non | |
| 5 | 20 20 20 20 30 | 22 | non | |
| 6 | 20 20 20 30 30 | 24 | non | |
| 7 | 20 20 30 30 30 | 26 | oui | **DEPASSEMENT** |
| 8 | 20 30 30 30 30 | 28 | oui | |
| 9 | 30 30 30 30 30 | 30 | oui | |
| 10 | 30 30 30 30 20 | 28 | oui | |
| 11 | 30 30 30 20 20 | 26 | oui | |
| 12 | 30 30 20 20 20 | 24 | non | **RETOUR_NORMAL** |
| 13 | 30 20 20 20 20 | 22 | non | |
| 14 | 20 20 20 20 20 | 20 | non | |

Note de préparation : un premier calcul à la main avait placé le dépassement à l'horodatage 8 ; le test automatique a révélé l'erreur. Bon exemple pour montrer l'intérêt de faire écrire le calcul avant le code.

# Points clés de la solution

- **Unary** : erreur gRPC transmise par `callback({ code, details })`.
- **Flux serveur** : l'erreur s'émet par `call.emit('error', { code, details })`. Pendant la préparation, `call.destroy(erreur)` ne transmettait pas le statut au client (l'appel restait en attente) : piège à signaler.
- **Bidirectionnel** : un `Subject` alimenté par l'événement `data` ; `groupBy` par capteur ; `bufferCount(5, 1)` donne une fenêtre glissante (les 4 premiers tampons sont incomplets : on les filtre) ; `scan` mémorise l'état « en dépassement » ; `filter` ne garde que les changements. `end` du client complète le Subject, ce qui termine le pipeline puis l'appel (`call.end()`).
- **Client** : un `Observable` qui ouvre l'appel, s'abonne aux mesures pour les écrire, termine l'envoi à leur fin (`call.end()`) mais continue de lire, et annule l'appel (`call.cancel()`) au désabonnement. Le code `CANCELLED` n'est pas remonté comme une erreur.
- **Echéance** : option `{ deadline: Date.now() + 2000 }` sur l'appel unary.

# Code de référence

<<< ref/tp4-grpc/src/serveur.ts

<<< ref/tp4-grpc/src/client.ts

# Réponses aux questions

1. **Non** : le numéro identifie le champ dans les données binaires ; le changer casse tous les clients déployés. Pour supprimer `type` : retirer le champ et déclarer `reserved 2;` (et `reserved "type";`) pour interdire sa réutilisation.
2. Une seule connexion et un seul appel portent tout le dialogue : **performance** (pas de nouvel appel par mesure, en-têtes compressés, multiplexage) et **réactivité** (le serveur pousse l'alerte dès qu'elle existe, sans que le client la demande). Aussi : contrôle de flux de bout en bout.
3. Les mesures s'accumulent d'abord dans les tampons ; le **contrôle de flux de HTTP/2** (fenêtres par flux) bloque ensuite l'émetteur : côté client, `call.write()` renvoie `false` et il faut attendre l'événement `drain`. Le client de référence ne le fait pas (le débit simulé est faible) : point d'amélioration à discuter.
4. **Non** : les navigateurs ne donnent pas accès aux trames HTTP/2 nécessaires à gRPC. Il faut **gRPC-Web** côté client et une passerelle (par exemple Envoy) qui traduit vers gRPC ; le flux bidirectionnel n'est pas pris en charge par gRPC-Web, il faudrait alors WebSocket ou SSE.
5. Statut **14, `UNAVAILABLE`** (vérifié : réponse en 46 ms avec le message « No connection established »). Une relance avec attente est raisonnable, car la documentation gRPC présente ce code comme le signe d'une indisponibilité probablement transitoire ; `EnregistrerCapteur` n'est toutefois pas idempotent (un second essai peut répondre `ALREADY_EXISTS` si le premier a abouti).

# Erreurs fréquentes

| Symptôme | Cause |
|---|---|
| `capteur_id` vide côté serveur | utilisation de `capteur_id` au lieu de `capteurId` (option `keepCase: false`) |
| alerte à chaque mesure | absence de détection de changement d'état |
| alertes de capteurs différents mélangées | moyenne calculée sur tout le flux, sans `groupBy` |
| client qui reste bloqué après la fin des mesures | `call.end()` jamais appelé, ou serveur qui ne termine pas son flux |
| `Historique` d'un capteur inconnu qui ne rend jamais la main | `call.destroy()` au lieu de `call.emit('error', ...)` |
| erreur `CANCELLED` affichée à chaque fin | erreur d'annulation non filtrée côté client |

# Grille d'observation formative (non notée)

| Critère | Acquis | En cours | Non acquis |
|---|---|---|---|
| Lecture du contrat, correspondance des noms de champs | | | |
| Statuts gRPC justes, échéance fixée | | | |
| Pipeline réactif par capteur, fenêtre glissante, changement d'état | | | |
| Fin et annulation propres des deux côtés | | | |
| Flux serveur et flux client fonctionnels | | | |
| Calcul du critère 4 fait avant le code | | | |
| `USAGE-IA.md` | | | |
