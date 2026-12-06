---
titre: TP4 - Télémétrie gRPC
sous_titre: Unary, flux serveur, flux client et streaming bidirectionnel réactif
entete: TP4 - Télémétrie gRPC
public: apprenant
sommaire: non
meta: Jour 2 matin (échauffement 15 min) et après-midi (1 h 45) - individuel ou binôme
---

# Objectifs

- Lire un contrat **Protobuf** et implémenter un service **gRPC** en Node.js.
- Mettre en oeuvre les **quatre modes** : unary, flux serveur, flux client, bidirectionnel.
- Traiter un flux bidirectionnel de façon **réactive** avec RxJS : regroupement par clé, fenêtre glissante, détection de changement d'état.
- Utiliser les **statuts** gRPC et les **échéances**.

Notions mobilisées : cours jour 1 partie 3 ; cours jour 2 partie 5.

# Contexte

Un service de supervision reçoit les mesures de capteurs (température, pression). Chaque capteur est d'abord **enregistré** avec un seuil d'alerte. Pendant la supervision, le service calcule pour chaque capteur la **moyenne glissante des 5 dernières mesures** et envoie une alerte quand cette moyenne **franchit** le seuil, dans un sens ou dans l'autre.

# Fichiers fournis

```text
tp4-grpc/proto/telemetrie.proto   le contrat : à lire en premier, à ne pas modifier
tp4-grpc/src/contrat.ts           chargement du .proto et types TypeScript correspondants
tp4-grpc/src/serveur.ts           squelette : une fonction par méthode du service (réponse UNIMPLEMENTED)
tp4-grpc/src/client.ts            squelette : enregistrer(), superviser() ; simuler() fourni
```

Démarrage : `$ npx tsx tp4-grpc/src/serveur.ts` (port 50051), puis dans un autre terminal `$ npx tsx tp4-grpc/src/client.ts`. Avec les options de chargement de `contrat.ts`, les champs `capteur_id` et `horodatage_ms` du `.proto` s'appellent `capteurId` et `horodatageMs` en TypeScript, les `int64` sont des `number` et les énumérations des textes.

# Travail demandé

## Etape 1 - Unary : enregistrer un capteur (échauffement, 15 min le matin, puis 15 min)

Serveur, `EnregistrerCapteur` :

- `id` vide ou `seuil` inférieur ou égal à 0 : statut `INVALID_ARGUMENT` avec un message explicite ;
- capteur déjà enregistré : statut `ALREADY_EXISTS` ;
- sinon : capteur mémorisé, réponse `accepte: true` et un message.

Client, `enregistrer(client, capteur)` : renvoie une `Promise<Accuse>`, rejetée avec l'erreur gRPC en cas de statut non OK ; l'appel porte une **échéance** de 2 secondes.

## Etape 2 - Bidirectionnel : superviser (50 min)

Serveur, `Superviser` :

1. Chaque mesure reçue est transmise à un pipeline RxJS.
2. Les mesures sont **regroupées par capteur**.
3. Pour chaque capteur enregistré, on calcule la moyenne des **5 dernières** mesures dès qu'il y en a 5, puis à chaque nouvelle mesure.
4. Une alerte `DEPASSEMENT` est émise quand la moyenne passe **au-dessus** du seuil (strictement), une alerte `RETOUR_NORMAL` quand elle repasse au-dessous ou au niveau du seuil. **Aucune alerte** n'est émise tant que l'état ne change pas. L'état initial est « normal ».
5. L'alerte porte la moyenne arrondie à 2 décimales, le seuil, et l'horodatage de la **dernière** mesure de la fenêtre.
6. Une mesure d'un capteur non enregistré produit une alerte `CAPTEUR_INCONNU`, sans interrompre le flux.
7. Quand le client termine son envoi, le serveur termine le flux d'alertes après avoir envoyé les dernières ; quand le client annule, le serveur libère son abonnement.

Client, `superviser(client, mesures$)` : renvoie un Observable d'alertes. Les mesures de `mesures$` sont écrites dans l'appel ; la fin de `mesures$` termine l'envoi ; se désabonner annule l'appel.

## Etape 3 - Flux serveur et flux client (25 min)

1. Le serveur conserve les mesures reçues par `Superviser` et `EnvoyerLot` (au plus 1 000 par capteur).
2. `Historique` (flux serveur) renvoie les `limite` dernières mesures du capteur (10 si `limite` vaut 0), puis termine. Capteur inconnu : statut `NOT_FOUND`.
3. `EnvoyerLot` (flux client) reçoit des mesures jusqu'à la fin de l'envoi, puis répond un `Bilan` : nombre de mesures et moyenne.
4. Testez ces deux méthodes depuis un script ou depuis Postman (nouvelle requête de type gRPC, en important `telemetrie.proto`).

## Etape 4 - Observation (15 min)

Avec le client fourni (`simuler('T1', 100, 60)` : 60 mesures, une toutes les 100 ms, sinusoïde entre 10 et 30), relevez les alertes reçues. Puis lancez **deux** clients en même temps sur deux capteurs différents et vérifiez que leurs alertes sont indépendantes.

# Critères de réussite

| N° | Observation | Résultat attendu |
|---|---|---|
| 1 | enregistrer `T1` (seuil 25) | `accepte: true` |
| 2 | enregistrer un capteur de seuil 0 | erreur, `code` = 3 (`INVALID_ARGUMENT`) |
| 3 | enregistrer `T1` une deuxième fois | erreur, `code` = 6 (`ALREADY_EXISTS`) |
| 4 | superviser `T1` avec les 15 valeurs `20, 20, 20, 20, 20, 30, 30, 30, 30, 30, 20, 20, 20, 20, 20`, horodatages 0 à 14 | exactement 2 alertes : `DEPASSEMENT` (moyenne 26, horodatage 7), puis `RETOUR_NORMAL` (moyenne 24, horodatage 12) |
| 5 | superviser avec une mesure du capteur `X9` non enregistré | une alerte `CAPTEUR_INCONNU` |
| 6 | `EnvoyerLot` avec 10, 20, 30, 40 pour `T1` | `{ nombre: 4, moyenne: 25 }` |
| 7 | `Historique` de `T1`, limite 3, juste après le critère 6 | les valeurs 20, 30, 40 |
| 8 | `Historique` de `X9` | erreur, `code` = 5 (`NOT_FOUND`) |
| 9 | client fourni (60 mesures simulées) | au moins une alerte, la première est un `DEPASSEMENT` |

Pour le critère 4, vérifiez d'abord **à la main** les moyennes glissantes et notez votre calcul dans `REPONSES.md`.

# Livrables

Dans `tp4-grpc/` : le code ; votre script de test des critères ; `REPONSES.md` ; `USAGE-IA.md`.

# Questions (REPONSES.md)

1. Les numéros de champs du `.proto` peuvent-ils être modifiés une fois le service en production ? Que faut-il faire pour supprimer le champ `type` de `Capteur` ?
2. Pourquoi le mode bidirectionnel est-il plus adapté que des appels unary répétés pour ce cas ? Citez deux caractéristiques architecturales.
3. Que se passe-t-il, côté serveur, si un client envoie des mesures plus vite que le serveur ne les traite ? Quel mécanisme du transport intervient ?
4. Un navigateur peut-il appeler ce service directement ? Que faudrait-il mettre en place ?
5. Quel statut gRPC le client reçoit-il si le serveur est arrêté ? Faut-il relancer l'appel ?
