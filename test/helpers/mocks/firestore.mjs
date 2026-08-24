// In-memory Firestore mock implementing the exact API surface src/services/*
// use, so service unit tests run in plain Node with no emulators.
//
// Supported: collection, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc,
// query, where (==, >=, <), orderBy, limit, onSnapshot, writeBatch,
// increment, serverTimestamp, arrayUnion, deleteField, getDocs.
//
// Model: docs live in a Map keyed by full path ('teamMembers/uid-a'). A
// collection is a prefix; query operators filter on plain fields (nested paths
// not supported). Timestamps are plain numbers (ms) via serverTimestamp().

let docs = new Map();
const listeners = new Set();

const now = () => Date.now();

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

export function __reset() {
  docs = new Map();
  listeners.clear();
}

export function __dump() {
  return new Map(docs);
}

// Helpers used by tests to seed / inspect state.
export function __seed(path, data) {
  docs.set(path, clone(data));
}

export function __get(path) {
  const d = docs.get(path);
  return d ? clone(d) : null;
}

export function __collection(pathPrefix) {
  const out = [];
  for (const [p, d] of docs) {
    if (p.startsWith(pathPrefix + '/') && !p.slice(pathPrefix.length + 1).includes('/')) {
      out.push({ id: p.slice(pathPrefix.length + 1), ...clone(d) });
    }
  }
  return out;
}

// --- field sentinels -------------------------------------------------------

export function serverTimestamp() {
  return { __ts: now() };
}

export function increment(n) {
  return { __inc: n };
}

export function arrayUnion(...values) {
  return { __union: values };
}

export function deleteField() {
  return { __delete: true };
}

// --- refs ------------------------------------------------------------------

export function collection(parent, ...segments) {
  if (typeof parent === 'string') {
    return { path: [parent, ...segments].filter(Boolean).join('/') };
  }
  return { path: [parent.path, ...segments].filter(Boolean).join('/') };
}

export function doc(parent, ...segments) {
  // doc(collection) with no extra segments → auto-id doc ref (like the real SDK).
  const parts = [parent.path, ...segments].filter(Boolean);
  if (parts.length === 1) {
    const id = `auto_${Math.random().toString(36).slice(2, 10)}`;
    parts.push(id);
  }
  const path = parts.join('/');
  return { path, id: path.split('/').pop() };
}

// --- queries ---------------------------------------------------------------

export function query(base, ...constraints) {
  return { base, constraints };
}

export function where(field, op, value) {
  return { field, op, value };
}

export function orderBy(field, dir = 'asc') {
  return { orderBy: field, dir };
}

export function limit(n) {
  return { limit: n };
}

function matches(doc, c) {
  const v = doc[c.field];
  switch (c.op) {
    case '==': return v === c.value;
    case '>=': return v >= c.value;
    case '<': return v < c.value;
    case '>': return v > c.value;
    case '<=': return v <= c.value;
    case 'array-contains': return Array.isArray(v) && v.includes(c.value);
    default: return true;
  }
}

function runQuery(q) {
  const prefix = q.base.path;
  let rows = [];
  for (const [p, d] of docs) {
    if (p.startsWith(prefix + '/') && !p.slice(prefix.length + 1).includes('/')) {
      rows.push({ path: p, id: p.slice(prefix.length + 1), data: clone(d) });
    }
  }
  for (const c of q.constraints) {
    if (c.field !== undefined && !('orderBy' in c) && !('limit' in c)) {
      rows = rows.filter((r) => matches(r.data, c));
    }
  }
  const order = q.constraints.find((c) => 'orderBy' in c);
  if (order) {
    rows.sort((a, b) => {
      const av = a.data[order.orderBy];
      const bv = b.data[order.orderBy];
      if (av === bv) return 0;
      const cmp = (av === undefined ? -Infinity : av) > (bv === undefined ? -Infinity : bv) ? 1 : -1;
      return order.dir === 'desc' ? -cmp : cmp;
    });
  }
  const lim = q.constraints.find((c) => 'limit' in c);
  if (lim) rows = rows.slice(0, lim.limit);
  return rows;
}

// --- reads -----------------------------------------------------------------

export async function getDoc(ref) {
  const d = docs.get(ref.path);
  return {
    id: ref.path.split('/').pop(),
    exists: () => !!d,
    data: () => clone(d),
    id2: ref.path.split('/').pop()
  };
}

export async function getDocs(q) {
  const rows = runQuery(q);
  return {
    size: rows.length,
    docs: rows.map((r) => ({
      id: r.id,
      data: () => clone(r.data)
    }))
  };
}

// --- writes ----------------------------------------------------------------

function applySentinel(obj, doc) {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object') {
      if ('__ts' in v) doc[k] = v.__ts;
      else if ('__inc' in v) doc[k] = (doc[k] || 0) + v.__inc;
      else if ('__union' in v) doc[k] = [...(Array.isArray(doc[k]) ? doc[k] : []), ...v.__union];
      else if ('__delete' in v) delete doc[k];
    }
  }
}

export async function setDoc(ref, data) {
  // Resolve sentinels (serverTimestamp/increment) just like the real SDK so
  // stored timestamps are usable numbers — matches updateDoc's behavior.
  const resolved = clone(data);
  applySentinel(resolved, resolved);
  docs.set(ref.path, resolved);
  notify(ref.path);
}

export async function updateDoc(ref, data) {
  const existing = docs.get(ref.path);
  if (!existing) throw new Error(`No document to update: ${ref.path}`);
  const next = clone(existing);
  for (const [k, v] of Object.entries(data)) {
    if (v && typeof v === 'object' && Object.keys(v).some((kk) => ['__ts', '__inc', '__union', '__delete'].includes(kk))) {
      const single = {};
      single[k] = v;
      applySentinel(single, next);
    } else {
      next[k] = clone(v);
    }
  }
  docs.set(ref.path, next);
  notify(ref.path);
}

export async function deleteDoc(ref) {
  docs.delete(ref.path);
  notify(ref.path);
}

export async function addDoc(ref, data) {
  const id = `auto_${Math.random().toString(36).slice(2, 10)}`;
  docs.set(`${ref.path}/${id}`, clone(data));
  notify(`${ref.path}/${id}`);
  return { id };
}

// Doc refs created via doc(collection) carry an auto id already; expose it for
// tests that need to reference the exact path written.
export function __docIdFromRef(ref) {
  return ref.id;
}

// --- batch -----------------------------------------------------------------

export function writeBatch() {
  const ops = [];
  return {
    set: (ref, data) => ops.push(['set', ref, data]),
    update: (ref, data) => ops.push(['update', ref, data]),
    delete: (ref) => ops.push(['delete', ref]),
    commit: async () => {
      for (const [kind, ref, data] of ops) {
        if (kind === 'set') docs.set(ref.path, clone(data));
        else if (kind === 'update') {
          const existing = docs.get(ref.path);
          if (!existing) throw new Error(`No document to update: ${ref.path}`);
          const next = clone(existing);
          for (const [k, v] of Object.entries(data)) {
            if (v && typeof v === 'object' && Object.keys(v).some((kk) => ['__ts', '__inc', '__union', '__delete'].includes(kk))) {
              const single = {};
              single[k] = v;
              applySentinel(single, next);
            } else {
              next[k] = clone(v);
            }
          }
          docs.set(ref.path, next);
        } else if (kind === 'delete') docs.delete(ref.path);
        notify(ref.path);
      }
      ops.length = 0;
    }
  };
}

// --- subscriptions ---------------------------------------------------------

function snapshotFor(q) {
  const rows = runQuery(q);
  return {
    docs: rows.map((r) => ({
      id: r.id,
      data: () => clone(r.data)
    }))
  };
}

function docSnapshotFor(ref) {
  const d = docs.get(ref.path);
  return {
    id: ref.path.split('/').pop(),
    exists: () => !!d,
    data: () => clone(d)
  };
}

function emitFor(l) {
  if (l.doc) {
    cbSnapshotForDoc(l);
  } else {
    l.cb(snapshotFor(l.q));
  }
}

function cbSnapshotForDoc(l) {
  l.cb(docSnapshotFor(l.docRef));
}

function notify(path) {
  for (const l of listeners) {
    if (l.doc) {
      if (l.docRef.path === path) emitFor(l);
    } else if (path.startsWith(l.prefix + '/')) {
      emitFor(l);
    }
  }
}

export function onSnapshot(q, cb) {
  // Doc ref ({ id, path }) → single-doc subscription (subscribeMyTeam).
  if (q && !q.base && q.id && q.path && !q.constraints) {
    const l = { doc: true, docRef: q, prefix: q.path, cb };
    listeners.add(l);
    queueMicrotask(() => cb(docSnapshotFor(q)));
    return () => listeners.delete(l);
  }
  // Accept either a query ({ base }) or a bare collection ref ({ path }) —
  // subscribeTeams/subscribePendingMembers pass a collection directly.
  const base = q.base || q;
  const prefix = base.path;
  const queryShape = { base, constraints: q.constraints || [] };
  const l = { q: queryShape, prefix, cb };
  listeners.add(l);
  // initial synchronous emission
  queueMicrotask(() => cb(snapshotFor(queryShape)));
  return () => listeners.delete(l);
}

// --- misc ------------------------------------------------------------------

export function initializeFirestore() {
  return { __mock: true };
}

export function connectFirestoreEmulator() {}
export function persistentLocalCache() {}
export function persistentMultipleTabManager() {}
