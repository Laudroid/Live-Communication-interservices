// Mesure d'ordres de grandeur : appel de fonction local vs requête HTTP sur la boucle locale (127.0.0.1).
import Fastify from 'fastify';
const mediane = (t: number[]) => { const s = [...t].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
function f(x: number) { return x * 2 + 1; }
// 1. appel de fonction : 10 millions d'appels, durée moyenne par appel
let acc = 0; const t0 = process.hrtime.bigint();
for (let i = 0; i < 10_000_000; i++) acc += f(i);
const nsFonction = Number(process.hrtime.bigint() - t0) / 10_000_000;
// 2. HTTP sur la boucle locale, connexion réutilisée (keep-alive), 2000 requêtes séquentielles
const app = Fastify(); app.get('/x', async () => ({ v: 1 }));
await app.listen({ port: 0, host: '127.0.0.1' });
const url = `http://127.0.0.1:${(app.server.address() as any).port}/x`;
for (let i = 0; i < 200; i++) await (await fetch(url)).json(); // échauffement
const durees: number[] = [];
for (let i = 0; i < 2000; i++) { const t = performance.now(); await (await fetch(url)).json(); durees.push(performance.now() - t); }
await app.close();
console.log(JSON.stringify({ nsParAppelFonction: nsFonction.toFixed(2), msHttpMediane: mediane(durees).toFixed(3), msHttpP99: [...durees].sort((a,b)=>a-b)[1979].toFixed(3), rapport: Math.round(mediane(durees) * 1e6 / nsFonction), acc: acc > 0 }));
