// CJS preload (mocha --require test/helpers/register-hooks.cjs) that registers
// synchronous in-thread resolve hooks. This avoids the mocha-on-Windows bug
// where a custom async loader (module.register) breaks ESM loading.
//
// Hooks: (1) remap the Firebase SDK + the app's own firebase.js to in-memory
// mocks, (2) resolve Vite-style extensionless relative imports ('./firebase').
// Also pins TZ=UTC so date-key tests are deterministic on any machine.
const { registerHooks } = require('node:module');
const { pathToFileURL, fileURLToPath } = require('node:url');
const path = require('node:path');

process.env.TZ = 'UTC';

const MOCK_ROOT = pathToFileURL(path.join(__dirname, 'mocks') + path.sep).href;
const SUFFIX = path.join('src', 'services', 'firebase.js');

const REMAP = {
  'firebase/app': `${MOCK_ROOT}app.mjs`,
  'firebase/auth': `${MOCK_ROOT}auth.mjs`,
  'firebase/firestore': `${MOCK_ROOT}firestore.mjs`
};

function isFirebaseJs(filePath) {
  const norm = filePath.replace(/\//g, path.sep);
  return norm.endsWith(SUFFIX);
}

function maybeSwap(resolved) {
  if (resolved && resolved.url) {
    try {
      const p = fileURLToPath(resolved.url);
      if (isFirebaseJs(p)) {
        return { url: `${MOCK_ROOT}firebase.mjs`, shortCircuit: true };
      }
    } catch {
      // non-file URL (node: builtins etc.) — leave as-is
    }
  }
  return resolved;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (REMAP[specifier]) {
      return { url: REMAP[specifier], shortCircuit: true };
    }
    try {
      return maybeSwap(nextResolve(specifier, context));
    } catch (e) {
      if (specifier.startsWith('./') || specifier.startsWith('../')) {
        try {
          return maybeSwap(nextResolve(`${specifier}.js`, context));
        } catch {
          // fall through
        }
      }
      throw e;
    }
  }
});


