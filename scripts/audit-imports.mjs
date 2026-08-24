// Dev-only audit: finds (a) unused named imports and (b) relative imports that
// don't resolve. Run: node scripts/audit-imports.mjs
import fs from 'node:fs';
import path from 'node:path';

const files = [];
function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    const s = fs.statSync(p);
    if (s.isDirectory()) walk(p);
    else if (/\.(js|jsx)$/.test(f)) files.push(p);
  }
}
walk('src');

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let unused = 0;
let broken = 0;

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');

  // --- unused named imports from any module ---
  const importRe = /import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = importRe.exec(src))) {
    const [, names, from] = m;
    // Skip type-only-ish or re-export style; simple named imports only.
    const parts = names.split(',').map((n) => n.trim()).filter(Boolean);
    const used = src.replace(m[0], '');
    for (let part of parts) {
      const asMatch = part.match(/^(.+?)\s+as\s+(\w+)$/);
      const local = asMatch ? asMatch[2] : part;
      if (!local) continue;
      const re = new RegExp(`\\b${escapeRe(local)}\\b`);
      if (!re.test(used)) {
        console.log(`UNUSED: ${f} → ${local} (from ${from})`);
        unused++;
      }
    }
  }

  // --- relative imports that don't resolve ---
  const relRe = /from\s*['"](\.[^'"]+)['"]/g;
  const dir = path.dirname(f);
  while ((m = relRe.exec(src))) {
    let target = m[1];
    const candidates = [target, target + '.js', target + '.jsx', target + '/index.js', target + '/index.jsx'];
    const ok = candidates.some((c) => {
      const p = path.resolve(dir, c);
      return fs.existsSync(p);
    });
    if (!ok) {
      console.log(`BROKEN: ${f} → ${target}`);
      broken++;
    }
  }
}

console.log(`\nAudit done. Unused imports: ${unused}, broken relative imports: ${broken}`);
