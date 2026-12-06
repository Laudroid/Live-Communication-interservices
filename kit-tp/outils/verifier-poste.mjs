// Vérification du poste avant le cours "Communication interservices".
// Fonctionne sous Windows, macOS et Linux. Lancer depuis le dossier du kit : node verifier-poste.mjs
// Aucun paquet à installer. Le script ne modifie rien sur le poste.
import { execSync } from 'node:child_process';
import net from 'node:net';

const resultats = [];
const noter = (nom, ok, detail) => { resultats.push({ nom, ok, detail }); };
const executer = (cmd) => execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], timeout: 20_000 }).toString().trim();

// 1. Node.js 22 ou plus récent (WebSocket natif, fetch, flux web)
const majeure = Number(process.versions.node.split('.')[0]);
noter('Node.js >= 22', majeure >= 22, `version ${process.versions.node}`);

// 2. npm
try { noter('npm', true, `version ${executer('npm -v')}`); } catch { noter('npm', false, 'introuvable'); }

// 3. Docker : client et moteur démarré
try { noter('Docker (moteur démarré)', true, `moteur ${executer('docker version --format "{{.Server.Version}}"')}`); }
catch { noter('Docker (moteur démarré)', false, 'client absent ou moteur arrêté : démarrez Docker Desktop ou le service docker'); }

// 4. Docker Compose v2 (commande "docker compose", sans tiret)
try { noter('Docker Compose v2', true, executer('docker compose version --short')); }
catch { noter('Docker Compose v2', false, 'commande "docker compose" indisponible'); }

// 5. Ports libres utilisés par les TP
const ports = { 3000: 'API REST (TP1 à TP3)', 50051: 'gRPC (TP4)', 8080: 'WebSocket (TP5)', 5672: 'RabbitMQ AMQP', 15672: 'RabbitMQ console', 9092: 'Kafka' };
const libre = (port) => new Promise((res) => {
  const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
  s.listen(port, '127.0.0.1');
});
for (const [port, usage] of Object.entries(ports)) {
  const ok = await libre(Number(port));
  noter(`Port ${port} libre`, ok, ok ? usage : `${usage} : port occupé (normal si les conteneurs du cours tournent déjà, sinon fermez le programme qui l'utilise)`);
}

// 6. Accès réseau au registre npm et à Docker Hub
for (const [nom, url] of [['Registre npm', 'https://registry.npmjs.org/rxjs'], ['Docker Hub', 'https://registry-1.docker.io/v2/']]) {
  try {
    const rep = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    noter(`Accès ${nom}`, rep.status < 500, `HTTP ${rep.status}`); // Docker Hub répond 401 sans jeton : c'est normal
  } catch (e) { noter(`Accès ${nom}`, false, `injoignable (${e.cause?.code ?? e.message}) : proxy ou pare-feu ?`); }
}

// 7. Images Docker du jour 3 déjà téléchargées (recommandé avant le cours)
for (const image of ['rabbitmq:4-management', 'apache/kafka:4.1.1']) {
  try { executer(`docker image inspect ${image}`); noter(`Image ${image}`, true, 'présente'); }
  catch { noter(`Image ${image}`, false, `absente : docker pull ${image}`); }
}

// Rapport
const largeur = Math.max(...resultats.map((r) => r.nom.length));
console.log('\nVérification du poste - Communication interservices\n');
for (const r of resultats) console.log(`${r.ok ? '[OK]  ' : '[KO]  '}${r.nom.padEnd(largeur)}  ${r.detail}`);
const ko = resultats.filter((r) => !r.ok).length;
console.log(ko === 0 ? '\nPoste prêt.\n' : `\n${ko} point(s) à corriger avant le cours.\n`);
process.exitCode = ko === 0 ? 0 : 1;
