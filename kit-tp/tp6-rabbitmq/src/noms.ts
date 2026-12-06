// Noms des files et paramètres (fourni aux apprenants).
export const URL_AMQP = process.env.URL_AMQP ?? 'amqp://cours:cours@localhost:5672';
export const FILE_PREPARATION = 'commandes.preparation';   // partie A et B
export const FILE_PAIEMENTS = 'paiements';                 // partie C
export const FILE_ATTENTE = 'paiements.attente';           // partie C : file de relance temporisée
export const FILE_DLQ = 'paiements.dlq';                   // partie C : dead-letter queue (messages "morts")
export const FILE_RPC = 'rpc.frais-de-port';               // partie D
export const MAX_TENTATIVES = 3;
export const DELAI_RELANCE_MS = 500;
export const PRIORITE_MAX = 10;
