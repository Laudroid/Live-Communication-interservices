# Communication interservices - kit des travaux pratiques

Mastère 1, 3 jours. Toutes les consignes sont dans les fiches PDF du dossier `documents/`.

## Démarrage rapide

```text
npm install
node outils/verifier-poste.mjs
npm run typecheck
```

## Lancer un TP

| TP | Commande | Port |
|---|---|---|
| TP1 | `npx tsx tp1-rest/src/serveur.ts` | 3000 |
| TP2 | `npx tsx tp2-reactif/src/serveur.ts` | 3000 |
| TP3 | `npx tsx tp3-versions/src/serveur.ts` | 3000 |
| TP4 | `npx tsx tp4-grpc/src/serveur.ts` | 50051 |
| TP5 | `npx tsx tp5-websocket/src/serveur.ts` | 8080 |
| TP6 | `docker compose up -d --wait rabbitmq` puis `npx tsx tp6-rabbitmq/src/demo.ts ...` | 5672, 15672 |
| TP7 | `docker compose up -d --wait kafka` puis `npx tsx tp7-kafka/src/demo.ts ...` | 9092 |

Rechargement automatique après chaque modification : remplacer `npx tsx` par `npx tsx watch`.
Arrêt des brokers en fin de journée : `docker compose down`.

Chaque TP se termine par un fichier `USAGE-IA.md` (modèle dans la fiche de prérequis).
