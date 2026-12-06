// TP3 - Gestion des versions de l'API. Vous pouvez reprendre votre code des TP1 et TP2.
// Lancement : npx tsx tp3-versions/src/serveur.ts
import Fastify from 'fastify';
import { creerDepot, total, type Commande } from '../../commun/donnees.ts';
import { estPointEntree } from '../../commun/lancement.ts';

export const TYPE_V1 = 'application/vnd.boutique.commande.v1+json';
export const TYPE_V2 = 'application/vnd.boutique.commande.v2+json';

/** Contrat v1 : voir la fiche TP3, tableau "Contrat v1". */
export function versionV1(c: Commande): unknown {
  // A IMPLEMENTER
  throw new Error('versionV1() non implémenté');
}

/** Contrat v2 : voir la fiche TP3, tableau "Contrat v2". */
export function versionV2(c: Commande): unknown {
  // A IMPLEMENTER
  throw new Error('versionV2() non implémenté');
}

export function construireServeur() {
  const app = Fastify({ logger: false });
  const depot = creerDepot();
  // Routes à implémenter (fiche TP3) :
  //   GET /v1/commandes/:id
  //   GET /v2/commandes/:id
  //   GET /commandes/:id      (version choisie par l'en-tête Accept)
  return app;
}

if (estPointEntree(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  construireServeur().listen({ port, host: '127.0.0.1' }).then(() => console.log(`TP3 sur http://localhost:${port}`));
}
