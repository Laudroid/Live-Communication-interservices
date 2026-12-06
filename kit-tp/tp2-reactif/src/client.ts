// TP2 partie C - client réactif consommant le flux NDJSON.
// Lancement (serveur TP2 démarré) : npx tsx tp2-reactif/src/client.ts
import { Observable } from 'rxjs';
import type { Commande } from '../../commun/donnees.ts';
import { estPointEntree } from '../../commun/lancement.ts';

/**
 * Transforme la réponse NDJSON de `url` en Observable : une valeur par ligne.
 * Exigence : se désabonner (ou take(n)) doit interrompre la requête HTTP en cours.
 */
export function fluxCommandes(url: string): Observable<Commande> {
  // A IMPLEMENTER
  throw new Error('fluxCommandes() non implémenté');
}

/** Observable émettant une seule valeur : total (centimes) des `n` premières commandes PAYEE du flux. */
export function totalPremieresPayees(url: string, n = 50): Observable<number> {
  // A IMPLEMENTER
  throw new Error('totalPremieresPayees() non implémenté');
}

if (estPointEntree(import.meta.url)) {
  totalPremieresPayees('http://localhost:3000/commandes/flux?nombre=100000')
    .subscribe((t) => console.log(`total des 50 premières commandes payées : ${t} centimes`));
}
