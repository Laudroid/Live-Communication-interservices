// TP7 partie C - consommateur qui "tombe en panne" (arrêt brutal du processus) à un moment choisi.
// Usage : npx tsx tp7-kafka/src/consommateur-panne.ts <groupe> <apres-traitement|avant-traitement> <commandeId> <journal> [panne] [idempotent]
//   <journal>    : fichier texte qui joue le rôle de la base de données (une ligne par événement traité)
//   panne        : le processus s'arrête (process.exit(1)) sur l'événement de séquence 1
//   idempotent   : un événement déjà présent dans le journal n'est pas retraité
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { kafka, SUJET, type Evenement } from './config.ts';

const [groupe, mode, commandeId, journal, panne, idem] = process.argv.slice(2);
const dejaTraites = () => (existsSync(journal) ? readFileSync(journal, 'utf8').split('\n').filter(Boolean) : []);

// Fourni : l'effet de bord du traitement (écriture d'une ligne dans le journal)
function effet(e: Evenement) {
  appendFileSync(journal, e.idEvenement + '\n');
  console.log(`TRAITE ${e.idEvenement}`);
}

const c = kafka.consumer({ groupId: groupe, sessionTimeout: 10_000, heartbeatInterval: 1_000 });
await c.connect();
await c.subscribe({ topic: SUJET, fromBeginning: true });
await c.run({
  autoCommit: false,
  eachMessage: async ({ partition, message }) => {
    const e: Evenement = JSON.parse(message.value!.toString());
    if (e.commandeId !== commandeId) return;
    // A IMPLEMENTER (fiche TP7, partie C) : commit, effet, panne simulée, idempotence, selon `mode`.
    // Fin de cycle fournie : après l'événement de séquence 2, le processus se termine normalement.
    if (e.sequence === 2) setImmediate(() => c.disconnect().then(() => process.exit(0)));
  },
});
