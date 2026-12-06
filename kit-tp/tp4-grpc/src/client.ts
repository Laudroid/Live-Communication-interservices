// TP4 - Client gRPC de télémétrie.
// Lancement (serveur démarré) : npx tsx tp4-grpc/src/client.ts
import * as grpc from '@grpc/grpc-js';
import { Observable, interval, map, take } from 'rxjs';
import { ServiceTelemetrie, type Capteur, type Accuse, type Mesure, type Alerte } from './contrat.ts';
import { estPointEntree } from '../../commun/lancement.ts';

export function creerClient(adresse = 'localhost:50051') {
  return new ServiceTelemetrie(adresse, grpc.credentials.createInsecure());
}

/** Etape 1 - appel unary EnregistrerCapteur sous forme de Promise, avec une échéance (deadline) de 2 s. */
export function enregistrer(client: any, c: Capteur): Promise<Accuse> {
  // A IMPLEMENTER
  throw new Error('enregistrer() non implémenté');
}

/**
 * Etape 2 - ouvre le flux bidirectionnel Superviser.
 * Les mesures émises par `mesures$` sont écrites dans le flux ; les alertes reçues sont émises par l'Observable renvoyé.
 * Se désabonner doit annuler l'appel gRPC.
 */
export function superviser(client: any, mesures$: Observable<Mesure>): Observable<Alerte> {
  // A IMPLEMENTER
  throw new Error('superviser() non implémenté');
}

/** Fourni : mesures simulées, sinusoïde de 10 à 30 autour de 20, une mesure toutes les `periodeMs`. */
export const simuler = (capteurId: string, periodeMs: number, n: number) =>
  interval(periodeMs).pipe(take(n), map((i): Mesure => ({
    capteurId, valeur: Math.round((20 + 10 * Math.sin(i / 3)) * 100) / 100, horodatageMs: Date.now(),
  })));

if (estPointEntree(import.meta.url)) {
  const client = creerClient();
  await enregistrer(client, { id: 'T1', type: 'temperature', seuil: 25 }).then((r) => console.log(r.message)).catch((e) => console.log(e.details));
  superviser(client, simuler('T1', 100, 60)).subscribe({
    next: (a) => console.log(`${a.niveau} ${a.capteurId} moyenne=${a.moyenne} seuil=${a.seuil}`),
    complete: () => { console.log('supervision terminée'); client.close(); },
  });
}
