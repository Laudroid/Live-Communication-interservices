// TP2 - Version réactive de l'API : composition non bloquante et flux avec back-pressure.
// Lancement : npx tsx tp2-reactif/src/serveur.ts
import Fastify from 'fastify';
import { creerDepot, fabriquerCommande, total } from '../../commun/donnees.ts';
import { consulterStock, estimerLivraison, pannes, appels } from '../../commun/services-amont.ts';
import { estPointEntree } from '../../commun/lancement.ts';

/** Compteurs à tenir à jour par le flux (partie B), exposés par GET /diagnostic. */
export const mesures = { produites: 0, termine: false, interrompu: false, maxTamponNaif: 0 };

export function construireServeur() {
  const app = Fastify({ logger: false });
  const depot = creerDepot();

  // Outil d'observation fourni : état des compteurs et des pannes simulées
  app.get('/diagnostic', async () => ({ mesures, pannes, appels }));
  // Outil fourni : activer ou désactiver une panne simulée, ex. POST /pannes/livraison?active=true
  app.post<{ Params: { nom: keyof typeof pannes }; Querystring: { active?: string } }>('/pannes/:nom', async (req) => {
    pannes[req.params.nom] = req.query.active === 'true';
    return pannes;
  });

  // Partie A : GET /commandes/:id/synthese        (A IMPLEMENTER)
  // Partie B : GET /commandes/flux?nombre=N       (A IMPLEMENTER)
  // Partie B': GET /commandes/flux-naif?nombre=N  (A IMPLEMENTER, contre-exemple)

  return app;
}

if (estPointEntree(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  construireServeur().listen({ port, host: '127.0.0.1' }).then(() => console.log(`TP2 sur http://localhost:${port}`));
}
