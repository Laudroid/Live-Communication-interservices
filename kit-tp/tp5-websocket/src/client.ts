// TP5 partie B - client en ligne de commande, réactif.
// Lancement : npx tsx tp5-websocket/src/client.ts <pseudo> <salon>
import type { MessageClient, MessageServeur } from './protocole.ts';
import { estPointEntree } from '../../commun/lancement.ts';

/** Fourni : mise en forme d'un message reçu pour l'affichage en console. */
export function formater(m: MessageServeur): string {
  switch (m.type) {
    case 'bienvenue': return `* bienvenue dans ${m.salon}, présents : ${m.presents.join(', ')}`;
    case 'message': return `[${m.horodatage.slice(11, 19)}] ${m.pseudo} : ${m.texte}`;
    case 'presence': return `* ${m.pseudo} ${m.evenement === 'arrivee' ? 'arrive' : 'part'} (${m.presents.length} présents)`;
    case 'erreur': return `! ${m.code} : ${m.message}`;
  }
}

if (estPointEntree(import.meta.url)) {
  const [pseudo = 'anonyme', salon = 'general'] = process.argv.slice(2);
  // A IMPLEMENTER (fiche TP5, partie B)
  console.log(`client non implémenté (${pseudo} / ${salon})`);
}
