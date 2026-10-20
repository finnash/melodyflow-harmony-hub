import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const [applicationId, authorId, logo, thumbnail, output] = process.argv.slice(2);
if (!/^\d{17,20}$/.test(applicationId || '') || !/^\d{17,20}$/.test(authorId || '') || !output) {
  throw new Error('Usage: node configure.mjs APPLICATION_ID DISCORD_USER_ID LOGO_URL THUMBNAIL_URL OUTPUT_DIRECTORY');
}
for (const url of [logo, thumbnail]) {
  if (!/^https:\/\/[^\s]+\.(png|jpe?g|webp|gif)$/i.test(url || '')) throw new Error('Provide direct HTTPS image URLs.');
}
const template = await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), 'presence.ts.template'), 'utf8');
await mkdir(output, { recursive: true });
await writeFile(path.join(output, 'presence.ts'), template.replace('__APPLICATION_ID__', applicationId).replace('__LOGO_URL__', logo));
await writeFile(path.join(output, 'metadata.json'), JSON.stringify({
  $schema: 'https://schemas.premid.app/metadata/1.17', apiVersion: 1,
  author: { name: 'Adith Garg', id: authorId }, service: 'Cadence',
  description: { en: 'Cadence is a music app with personalized discovery, synced lyrics and shared listening.' },
  url: 'melodyflow-harmony-hub.lovable.app',
  regExp: '^https://melodyflow-harmony-hub\\.lovable\\.app(?:/|$)',
  version: '1.0.0', logo, thumbnail, color: '#BFA26A', category: 'music', tags: ['music', 'cadence', 'audio'],
}, null, 2) + '\n');
console.log('Cadence activity created. Validate and test using the PreMiD Activities CLI.');