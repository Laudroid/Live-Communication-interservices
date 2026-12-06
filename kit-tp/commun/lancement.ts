// Vrai si le fichier appelant est celui lancé par "npx tsx fichier.ts" (fonctionne aussi sous Windows).
import { pathToFileURL } from 'node:url';
export const estPointEntree = (metaUrl: string) =>
  process.argv[1] !== undefined && metaUrl === pathToFileURL(process.argv[1]).href;
