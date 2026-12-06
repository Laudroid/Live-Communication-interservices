// TP6 - RabbitMQ, modèle point à point. Fonctions à implémenter (fiche TP6).
import amqp, { type Channel, type ConsumeMessage } from 'amqplib';
import { randomUUID } from 'node:crypto';
import * as N from './noms.ts';

export const connecter = () => amqp.connect(N.URL_AMQP);

/** Partie A puis C et D : déclare toutes les files avec leurs arguments (fiche TP6, tableau des files). */
export async function declarerTopologie(ch: Channel): Promise<void> {
  // A IMPLEMENTER
}

/**
 * Partie A : publie `corps` (objet JSON) dans `file`, avec les propriétés standard demandées par la fiche
 * (persistance, type de contenu, identifiant, horodatage, type, en-tête x-source) et la priorité éventuelle.
 */
export function publier(ch: Channel, file: string, corps: unknown, options: { priorite?: number; type?: string } = {}): boolean {
  // A IMPLEMENTER
  throw new Error('publier() non implémenté');
}

/** Partie A : consomme `file` avec acquittement manuel et le `prefetch` donné. */
export async function consommer(ch: Channel, file: string, prefetch: number, traiter: (corps: any, msg: ConsumeMessage) => Promise<void>) {
  // A IMPLEMENTER
  throw new Error('consommer() non implémenté');
}

/** Partie C : numéro de la tentative en cours pour ce message (1 pour la première livraison). */
export function tentatives(msg: ConsumeMessage): number {
  // A IMPLEMENTER
  throw new Error('tentatives() non implémenté');
}

/** Partie C : consomme la file des paiements avec relance temporisée puis dead-letter queue. */
export async function consommerPaiements(ch: Channel, traiter: (corps: any, tentative: number) => Promise<void>) {
  // A IMPLEMENTER
  throw new Error('consommerPaiements() non implémenté');
}

/** Partie D : serveur request-reply du calcul des frais de port. */
export async function servirFraisDePort(ch: Channel) {
  // A IMPLEMENTER
  throw new Error('servirFraisDePort() non implémenté');
}

/** Partie D : client request-reply. demanderFraisDePort rejette avec l'erreur "pas de réponse" après `delaiMs`. */
export async function creerClientRpc(ch: Channel): Promise<{ demanderFraisDePort(poidsKg: number, delaiMs?: number): Promise<{ poidsKg: number; frais: number }> }> {
  // A IMPLEMENTER
  throw new Error('creerClientRpc() non implémenté');
}
