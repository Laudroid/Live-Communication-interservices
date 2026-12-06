// TP5 - Serveur de chat WebSocket.
// Lancement : npx tsx tp5-websocket/src/serveur.ts   (port 8080)
import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { LONGUEUR_MAX_TEXTE, TAILLE_HISTORIQUE, type MessageClient, type MessageServeur, type MessageChat } from './protocole.ts';
import { estPointEntree } from '../../commun/lancement.ts';

/**
 * Crée le serveur HTTP + WebSocket du chat.
 * `intervallePingMs` : période du battement de coeur (partie A, étape 4).
 */
export function creerServeurChat(intervallePingMs = 10_000) {
  // Partie C (extension) : le serveur HTTP servira aussi GET /salons/:nom/flux en SSE
  const httpServeur = http.createServer((req, res) => { res.writeHead(404).end(); });
  const wss = new WebSocketServer({ server: httpServeur });

  wss.on('connection', (ws) => {
    // A IMPLEMENTER : traitement des messages du protocole (protocole.ts)
    ws.on('message', (brut) => {
      ws.send(JSON.stringify({ type: 'erreur', code: 'TYPE_INCONNU', message: 'serveur non implémenté' }));
    });
  });

  return { httpServeur, wss, fermer: () => { wss.close(); httpServeur.close(); } };
}

if (estPointEntree(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080);
  creerServeurChat().httpServeur.listen(port, () => console.log(`TP5 chat sur ws://localhost:${port}`));
}
