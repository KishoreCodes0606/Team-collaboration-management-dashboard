import { db } from './firebase';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { ACTIVITY_LABELS, ACTIVITY_TYPES, formatClockTime } from '../utils/displayFormat';

// Team-scoped activity feed. Rules only allow reading your own team's entries
// (super user sees everything), so non-super queries carry the teamId constraint.
export const subscribeActivities = ({ role, teamId }, callback) => {
  const base = collection(db, 'activities');
  const q = role === 'super_user'
    ? query(base, orderBy('createdAt', 'desc'), limit(50))
    : query(base, where('teamId', '==', teamId || ''), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(q, (snapshot) => {
    const activities = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        user: 'System',
        avatar: '/profile-pic.png',
        action: ACTIVITY_LABELS[data.type] || 'Activity',
        timestamp: formatClockTime(data.createdAt),
        details: data.message || '',
        type: ACTIVITY_TYPES[data.type] || 'info'
      };
    });
    callback(activities);
  });
};
