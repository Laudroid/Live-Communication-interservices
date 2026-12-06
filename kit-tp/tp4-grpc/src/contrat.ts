// Chargement dynamique du .proto et types TypeScript écrits à la main (fourni aux apprenants).
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { fileURLToPath } from 'node:url';

const chemin = fileURLToPath(new URL('../proto/telemetrie.proto', import.meta.url));
const definition = protoLoader.loadSync(chemin, {
  keepCase: false,  // capteur_id devient capteurId côté JavaScript
  longs: Number,    // int64 converti en number
  enums: String,    // les énumérations circulent sous forme de texte
  defaults: true,   // champs absents remplis par leur valeur par défaut
});
export const paquet = grpc.loadPackageDefinition(definition) as any;
export const ServiceTelemetrie = paquet.telemetrie.v1.Telemetrie;

export interface Capteur { id: string; type: string; seuil: number }
export interface Accuse { accepte: boolean; message: string }
export interface Mesure { capteurId: string; valeur: number; horodatageMs: number }
export interface DemandeHistorique { capteurId: string; limite: number }
export interface Bilan { nombre: number; moyenne: number }
export type Niveau = 'NIVEAU_INCONNU' | 'DEPASSEMENT' | 'RETOUR_NORMAL' | 'CAPTEUR_INCONNU';
export interface Alerte { capteurId: string; niveau: Niveau; moyenne: number; seuil: number; horodatageMs: number }
