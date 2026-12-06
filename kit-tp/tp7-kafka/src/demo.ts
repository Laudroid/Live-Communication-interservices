// TP7 - Outil fourni pour les parties A et B, à lancer dans plusieurs terminaux.
//   npx tsx tp7-kafka/src/demo.ts init                    (re)crée le sujet
//   npx tsx tp7-kafka/src/demo.ts publier 30              publie le cycle de vie de 30 commandes
//   npx tsx tp7-kafka/src/demo.ts publier-cycle D00001    publie le cycle de vie d'une commande choisie
//   npx tsx tp7-kafka/src/demo.ts consommer facturation F1    instance F1 du groupe facturation
import * as K from './evenements.ts';

const [commande, a1, a2] = process.argv.slice(2);
switch (commande) {
  case 'init':
    await K.supprimerSujet(); await new Promise((r) => setTimeout(r, 1000)); await K.creerSujet(); console.log('sujet prêt'); break;
  case 'publier': {
    const p = await K.creerProducteur();
    await K.publierCycles(p, Array.from({ length: Number(a1 ?? 10) }, (_, i) => `C${String(i + 1).padStart(5, '0')}`));
    await p.disconnect(); console.log('publié'); break;
  }
  case 'publier-cycle': {
    const p = await K.creerProducteur();
    await K.publierCycles(p, [a1 ?? 'D00001']);
    await p.disconnect(); console.log(`cycle de ${a1 ?? 'D00001'} publié`); break;
  }
  case 'consommer': {
    const c = await K.demarrerConsommateur(a1 ?? 'facturation', async (e, partition) => console.log(`${a2 ?? 'X'} p${partition} ${e.commandeId} ${e.type}`));
    // Ctrl+C : quitter proprement le groupe (rééquilibrage immédiat au lieu d'attendre le délai de session)
    process.on('SIGINT', () => { c.disconnect().then(() => process.exit(0)); });
    break;
  }
  default: console.log('commande inconnue');
}
