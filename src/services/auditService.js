import { auth, db } from './firebase';
import { collection, addDoc, query, orderBy, limit, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { AUDIT_TYPE_BY_EVENT, AUDIT_ACTION_BY_EVENT, formatTimestamp } from '../utils/displayFormat';

export const subscribeAuditLogs = (callback) => {
  const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(q, (snapshot) => {
    const logs = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        timestamp: formatTimestamp(data.createdAt),
        type: AUDIT_TYPE_BY_EVENT[data.eventType] || 'INFO',
        action: AUDIT_ACTION_BY_EVENT[data.eventType] || data.eventType || 'Event',
        details: data.detail || ''
      };
    });
    callback(logs);
  });
};

// Client-side audit write (replaces the auditLogEvent callable — Cloud Functions
// need the paid Blaze plan). Firestore rules force self-attribution
// (actorUid == request.auth.uid) and whitelist event types, so a user can only
// log their own real actions. Best-effort: never blocks the UI on failure.
export const writeAuditLog = async (eventType, detail) => {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: uid,
      eventType,
      detail: detail || `User performed ${eventType}`,
      createdAt: serverTimestamp()
    });
  } catch (e) {
    // audit logging must not block UX
    console.warn('Audit log error:', e.message);
  }
};
