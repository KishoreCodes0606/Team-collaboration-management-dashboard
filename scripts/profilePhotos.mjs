/**
 * Base64 avatar map for the seed scripts.
 *
 * The app's avatar pipeline (Spark plan — no Firebase Storage) stores member
 * photos as small base64 data URLs on the member doc. The initial personas use
 * hardcoded `/profile-*.png|jpeg` paths, so this module converts every image in
 * public/ into a 256x256 STRICTLY 1:1 JPEG data URL (same pipeline the browser
 * crop uses: square cover-crop, then downscale) and maps initialData's photo
 * path (e.g. '/profile-mansi.jpeg') to that data URL.
 *
 * Used by seed-emulators.mjs and seed-production.mjs so both environments carry
 * the seeded photos as base64, exactly like the feature writes them.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Jimp } from 'jimp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

const EXTENSIONS = new Set(['.png', '.jpeg', '.jpg', '.webp', '.gif', '.bmp']);

// path ('/profile-mansi.jpeg') -> 'data:image/jpeg;base64,...' (256x256, 1:1)
export async function loadAvatarDataUrls() {
  const map = {};
  const files = fs.existsSync(publicDir)
    ? fs.readdirSync(publicDir).filter((f) => EXTENSIONS.has(path.extname(f).toLowerCase()))
    : [];
  for (const file of files) {
    const abs = path.join(publicDir, file);
    const image = await Jimp.read(abs);
    // Strict 1:1 — cover() center-crops to a square, then downscales (jimp v1
    // API: cover({ w, h }) and getBase64 are promise-based).
    // Quality 82 matches the app's own crop pipeline (imageUtils.js) so seeded
    // avatars stay in the same ~15-40 KB range. jimp's default quality is very
    // high and balloons the base64 — e.g. the posterized profile-pic.png would
    // re-encode to 116 KB instead of ~18 KB.
    image.cover({ w: 256, h: 256 });
    map[`/${file}`] = await image.getBase64('image/jpeg', { quality: 82 });
  }
  return map;
}

// Resolve a member's photo field: base64 for seeded images, else keep the path.
export const resolvePhoto = (photoPath, avatarMap) =>
  photoPath && avatarMap[photoPath] ? avatarMap[photoPath] : photoPath || '';
