// TP4 - Serveur gRPC de télémétrie.
// Lancement : npx tsx tp4-grpc/src/serveur.ts   (port 50051)
import * as grpc from '@grpc/grpc-js';
import { ServiceTelemetrie, type Capteur, type Accuse, type Mesure, type Alerte, type DemandeHistorique, type Bilan } from './contrat.ts';
import { estPointEntree } from '../../commun/lancement.ts';

export const TAILLE_FENETRE = 5;

export function creerServeur() {
  const capteurs = new Map<string, Capteur>();

  const implementation: grpc.UntypedServiceImplementation = {
    // Etape 1 - unary
    EnregistrerCapteur(call: grpc.ServerUnaryCall<Capteur, Accuse>, callback: grpc.sendUnaryData<Accuse>) {
      // A IMPLEMENTER
      callback({ code: grpc.status.UNIMPLEMENTED, details: 'EnregistrerCapteur non implémenté' });
    },
    // Etape 3 - flux serveur
    Historique(call: grpc.ServerWritableStream<DemandeHistorique, Mesure>) {
      // A IMPLEMENTER
      call.emit('error', { code: grpc.status.UNIMPLEMENTED, details: 'Historique non implémenté' });
    },
    // Etape 3 - flux client
    EnvoyerLot(call: grpc.ServerReadableStream<Mesure, Bilan>, callback: grpc.sendUnaryData<Bilan>) {
      // A IMPLEMENTER
      callback({ code: grpc.status.UNIMPLEMENTED, details: 'EnvoyerLot non implémenté' });
    },
    // Etape 2 - flux bidirectionnel
    Superviser(call: grpc.ServerDuplexStream<Mesure, Alerte>) {
      // A IMPLEMENTER
      call.emit('error', { code: grpc.status.UNIMPLEMENTED, details: 'Superviser non implémenté' });
    },
  };

  const serveur = new grpc.Server();
  serveur.addService(ServiceTelemetrie.service, implementation);
  return serveur;
}

export function demarrer(adresse = '127.0.0.1:50051'): Promise<{ serveur: grpc.Server; port: number }> {
  const serveur = creerServeur();
  return new Promise((res, rej) =>
    serveur.bindAsync(adresse, grpc.ServerCredentials.createInsecure(), (err, port) => (err ? rej(err) : res({ serveur, port }))));
}

if (estPointEntree(import.meta.url)) {
  demarrer(process.env.ADRESSE ?? '127.0.0.1:50051').then(({ port }) => console.log(`TP4 gRPC sur le port ${port}`));
}
