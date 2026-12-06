// TP7 - Kafka, modèle publish/subscribe. Fonctions à implémenter (fiche TP7).
import type { Consumer, Producer, KafkaMessage } from 'kafkajs';
import { kafka, SUJET, PARTITIONS, type Evenement, type TypeEvenement } from './config.ts';

/** Crée le sujet SUJET avec PARTITIONS partitions s'il n'existe pas. */
export async function creerSujet(): Promise<void> {
  // A IMPLEMENTER
}

/** Fourni : supprime le sujet (remise à zéro entre deux essais). */
export async function supprimerSujet() {
  const admin = kafka.admin(); await admin.connect();
  if ((await admin.listTopics()).includes(SUJET)) await admin.deleteTopics({ topics: [SUJET] });
  await admin.disconnect();
}

/** Crée et connecte un producteur idempotent. */
export async function creerProducteur(): Promise<Producer> {
  // A IMPLEMENTER
  throw new Error('creerProducteur() non implémenté');
}

/**
 * Publie, pour chaque commande, les 3 événements de son cycle de vie (format Evenement, fiche TP7).
 * Exigence : les événements d'une même commande sont lus dans l'ordre par tout consommateur.
 */
export async function publierCycles(p: Producer, commandeIds: string[]): Promise<void> {
  // A IMPLEMENTER
}

export type ModeCommit = 'apres-traitement' | 'avant-traitement';

/** Démarre un consommateur du groupe `groupId`, lecture depuis le début, commit manuel selon `mode`. */
export async function demarrerConsommateur(groupId: string, traiter: (e: Evenement, partition: number) => Promise<void>, mode: ModeCommit = 'apres-traitement'): Promise<Consumer> {
  // A IMPLEMENTER
  throw new Error('demarrerConsommateur() non implémenté');
}
