// TP6 - Outil fourni pour lancer chaque partie à la main, dans plusieurs terminaux.
// Exemples :
//   npx tsx tp6-rabbitmq/src/demo.ts publier 10            publie 10 commandes à préparer
//   npx tsx tp6-rabbitmq/src/demo.ts publier-prio          publie 4 messages de priorités 1 et 9
//   npx tsx tp6-rabbitmq/src/demo.ts consommer A 300 1     consommateur "A", 300 ms par message, prefetch 1 (défaut)
//   npx tsx tp6-rabbitmq/src/demo.ts paiement P1 1         publie le paiement P1 qui échouera 1 fois
//   npx tsx tp6-rabbitmq/src/demo.ts payer                 consommateur des paiements
//   npx tsx tp6-rabbitmq/src/demo.ts servir-frais          serveur request-reply
//   npx tsx tp6-rabbitmq/src/demo.ts frais 3.2             client request-reply
import * as M from './messagerie.ts';
import * as N from './noms.ts';

const [commande, a1, a2, a3] = process.argv.slice(2);
const conn = await M.connecter();
const ch = await conn.createChannel();
await M.declarerTopologie(ch);
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

switch (commande) {
  case 'publier':
    for (let i = 1; i <= Number(a1 ?? 5); i++) M.publier(ch, N.FILE_PREPARATION, { id: `C${String(i).padStart(5, '0')}` });
    await attendre(200); await conn.close(); break;
  case 'publier-prio':
    for (const [id, p] of [['b1', 1], ['h1', 9], ['b2', 1], ['h2', 9]] as const) M.publier(ch, N.FILE_PREPARATION, { id }, { priorite: p });
    await attendre(200); await conn.close(); break;
  case 'consommer':
    await M.consommer(ch, N.FILE_PREPARATION, Number(a3 ?? 1), async (c) => { console.log(`${a1 ?? 'A'} traite ${c.id}`); await attendre(Number(a2 ?? 300)); });
    break;
  case 'paiement':
    M.publier(ch, N.FILE_PAIEMENTS, { id: a1 ?? 'P1', echecs: Number(a2 ?? 0) }, { type: 'paiement' });
    await attendre(200); await conn.close(); break;
  case 'payer':
    await M.consommerPaiements(ch, async (c, n) => {
      console.log(`paiement ${c.id}, tentative ${n}`);
      if (n <= c.echecs) throw new Error(`échec simulé ${n}/${c.echecs}`);
      console.log(`paiement ${c.id} accepté`);
    });
    break;
  case 'servir-frais':
    await M.servirFraisDePort(ch); console.log('serveur de frais de port prêt'); break;
  case 'frais': {
    const rpc = await M.creerClientRpc(ch);
    console.log(await rpc.demanderFraisDePort(Number(a1 ?? 1)).catch((e) => e.message));
    await conn.close(); break;
  }
  default:
    console.log('commande inconnue, voir les exemples en tête de fichier'); await conn.close();
}
