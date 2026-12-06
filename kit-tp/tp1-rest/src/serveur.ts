// TP1 - API REST synchrone de gestion de commandes, niveau 3 du modèle de Richardson.
// Lancement : npx tsx tp1-rest/src/serveur.ts   (port 3000 par défaut, variable PORT pour changer)
import Fastify, { type FastifyInstance } from 'fastify';
import { creerDepot, total, type Commande } from '../../commun/donnees.ts';
import { estPointEntree } from '../../commun/lancement.ts';
// import { probleme } from './probleme.ts';

/**
 * Représentation HAL d'une commande : les champs de la commande, son total (centimes)
 * et un objet _links dont le contenu dépend du statut (voir la fiche TP1, tableau des transitions).
 */
export function representer(c: Commande) {
  // A IMPLEMENTER
  return { ...c, total: total(c) };
}

export function construireServeur(): FastifyInstance {
  const app = Fastify({ logger: false });
  const depot = creerDepot();

  // Routes à implémenter (détail dans la fiche TP1) :
  //   GET  /
  //   GET  /commandes?page=&taille=
  //   GET  /commandes/:id
  //   POST /commandes
  //   POST /commandes/:id/paiement
  //   POST /commandes/:id/expedition
  //   POST /commandes/:id/annulation
  // Gestion des erreurs : toutes les erreurs au format application/problem+json.

  app.get('/', async () => ({ message: 'TP1 : point d\'entrée à compléter' }));

  return app;
}

if (estPointEntree(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  construireServeur().listen({ port, host: '127.0.0.1' }).then(() => console.log(`TP1 sur http://localhost:${port}`));
}
