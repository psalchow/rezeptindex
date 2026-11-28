import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { parseDataTs, transformRecipe } from './transform.js';

const src = process.argv[2];
if (!src) {
  console.error('usage: npm run import -- <path to old rezeptIndex app>');
  process.exit(1);
}
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../server/data');
const full = path.join(out, 'images/full');
const thumb = path.join(out, 'images/thumb');
const imgSrc = path.join(src, 'src/assets/imgs');

await mkdir(full, { recursive: true });
await mkdir(thumb, { recursive: true });

const recipes = parseDataTs(await readFile(path.join(src, 'src/pages/home/data.ts'), 'utf8')).map(transformRecipe);
await writeFile(path.join(out, 'recipes.json'), JSON.stringify(recipes));

const images = [...new Set(recipes.map((r) => r.image))];
const bad = images.filter((i) => !/^[0-9]+\.jpg$/.test(i));
if (bad.length) throw new Error(`unexpected image names: ${bad.slice(0, 5).join(', ')}`);

let next = 0;
async function worker() {
  while (next < images.length) {
    const name = images[next++];
    const input = path.join(imgSrc, name);
    await sharp(input).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 80 }).toFile(path.join(full, name));
    await sharp(input).rotate().resize(160, 160, { fit: 'cover' }).jpeg({ quality: 70 }).toFile(path.join(thumb, name));
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
await copyFile(path.join(src, 'resources/icon.png'), path.join(out, 'icon.png'));
console.log(`${recipes.length} recipes, ${images.length} images`);
