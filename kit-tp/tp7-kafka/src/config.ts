// Configuration partagée (fournie aux apprenants).
import { Kafka, logLevel } from 'kafkajs';
process.env.KAFKAJS_NO_PARTITIONER_WARNING = '1';

export const SUJET = 'commandes.evenements';
export const PARTITIONS = 3;
export const kafka = new Kafka({
  clientId: 'tp7',
  brokers: [process.env.KAFKA ?? 'localhost:9092'],
  logLevel: logLevel.NOTHING,
});

export type TypeEvenement = 'COMMANDE_CREEE' | 'COMMANDE_PAYEE' | 'COMMANDE_EXPEDIEE';
export interface Evenement { idEvenement: string; commandeId: string; type: TypeEvenement; sequence: number; horodatage: string }
