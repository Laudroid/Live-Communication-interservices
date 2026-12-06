---
titre: Prérequis et installation du poste
sous_titre: A faire avant le premier jour, environ 30 minutes
entete: Prérequis et installation
public: apprenant
sommaire: non
meta: Mastère 1 - à envoyer aux apprenants une semaine avant le cours
---

# Ce qu'il faut savoir avant le cours

- **JavaScript ou TypeScript** : fonctions, objets, classes, modules `import`/`export`, `async`/`await` et promesses. Le cours utilise TypeScript, mais seuls les types simples (interfaces, types d'union, génériques élémentaires) sont nécessaires.
- **REST et HTTP** : vus en année précédente (méthodes, codes, JSON). Le cours commence par un point sur vos connaissances.
- **Terminal** : se déplacer dans des dossiers, lancer une commande, ouvrir plusieurs terminaux en même temps.
- **Docker** : savoir ce qu'est une image et un conteneur ; aucune expérience de Docker Compose n'est exigée.

# Logiciels à installer

| Logiciel | Version | Vérification |
|---|---|---|
| Node.js | 22 ou plus récent ; versions LTS conseillées : 24 ou 26 | `node -v` |
| npm | fourni avec Node.js | `npm -v` |
| Docker Desktop (Windows, macOS) ou Docker Engine (Linux) | récent, moteur démarré | `docker version` |
| Docker Compose | v2, commande `docker compose` (sans tiret) | `docker compose version` |
| Un éditeur de code | Visual Studio Code conseillé | |
| Postman | application de bureau ; ou Bruno, ou curl à défaut | |
| curl | inclus dans Windows 10 et 11, macOS et la plupart des distributions Linux | `curl --version` |

Sous Windows, Docker Desktop utilise WSL 2 : suivez l'assistant d'installation et redémarrez si demandé. Les commandes du cours fonctionnent dans PowerShell, dans le Terminal macOS et dans un terminal Linux.

# Installation du kit

1. Décompressez l'archive du kit dans un dossier **sans espace ni accent** dans son chemin (par exemple `C:\cours\interservices` ou `~/cours/interservices`).
2. Ouvrez un terminal dans ce dossier et installez les dépendances :

```text
$ npm install
```

3. Téléchargez à l'avance les images Docker du jour 3 (environ 370 Mo à télécharger et 710 Mo sur disque, valeurs relevées sur Docker Hub et après installation, architecture amd64 ; à faire chez vous, le réseau de la salle sera partagé par tout le groupe) :

```text
$ docker pull rabbitmq:4-management
$ docker pull apache/kafka:4.1.1
```

4. Lancez le script de vérification du poste :

```text
$ node outils/verifier-poste.mjs
```

Le script vérifie Node.js, npm, Docker, Docker Compose, la disponibilité des ports 3000, 50051, 8080, 5672, 15672 et 9092, l'accès au registre npm et à Docker Hub, et la présence des deux images. Il ne modifie rien sur votre poste.

5. Vérifiez que le typage du projet est correct :

```text
$ npm run typecheck
```

La commande ne doit afficher aucune erreur.

**Résultat attendu** : toutes les lignes du script de vérification commencent par `[OK]` et la dernière ligne indique « Poste prêt. ». Si une ligne commence par `[KO]`, appliquez l'indication affichée ; si le problème persiste, signalez-le au formateur **avant** le premier jour en joignant la sortie complète du script.

# Arborescence du kit

```text
interservices/
  package.json            dépendances et scripts npm
  tsconfig.json           configuration TypeScript
  docker-compose.yml      RabbitMQ et Kafka (jour 3)
  commun/                 code partagé fourni (données, services simulés)
  outils/                 vérification du poste, mesure de latence
  tp1-rest/ ... tp7-kafka/  un dossier par TP, avec ses squelettes
```

# Le livrable USAGE-IA.md

Chaque TP se termine par un fichier `USAGE-IA.md` placé à la racine du dossier du TP. Vous y consignez honnêtement votre usage des assistants d'intelligence artificielle (ChatGPT, Copilot, Claude, Mistral...). L'usage de l'IA est autorisé ; ne pas le déclarer ne l'est pas. Ce fichier est lu par le formateur et sert de support à un échange, il n'est pas noté.

Modèle à recopier :

```markdown
# USAGE-IA - TPx - Prénom Nom

## 1. Utilisations
| Etape du TP | Outil | Pourquoi | Ce que j'ai demandé (résumé) |
|---|---|---|---|

## 2. Réponses refusées
| Réponse proposée (résumé) | Motif du refus (fausse, hors sujet, incomprise, non testée...) |
|---|---|

## 3. Corrections apportées
| Ce que l'IA a produit | Ce que j'ai corrigé | Comment j'ai vérifié |
|---|---|---|

## 4. Bilan
Ce que j'ai appris par moi-même ; ce que je saurais refaire sans IA.
```

Si vous n'avez pas utilisé l'IA pendant un TP, écrivez-le simplement dans la section 1.

# En cas de problème le premier jour

- Port déjà occupé : identifiez le programme qui l'utilise ou changez le port avec la variable `PORT` (TP1 à TP3 et TP5).
- Proxy d'entreprise ou d'école : configurez `npm config set proxy ...` et le proxy de Docker Desktop.
- Pas de Docker possible sur votre poste : prévenez le formateur, un binôme vous sera proposé pour le jour 3.
