import { auth, db } from './firebase';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { inferNotificationTitle, formatNotificationTime } from '../utils/displayFormat';

// Notifications are PERSONAL — they belong to the authenticated account, never
// the impersonated persona. The rules gate reads on isSelf(auth.uid), so the
// collection path must be the real auth uid: when a super user impersonates a
// member, currentUser.id is the member but the session is still the super
// user, and a listener on the member's notifications would be denied.
const realUid = (fallback) => auth.currentUser?.uid || fallback;

export const subscribeNotifications = (userId, callback) => {
  const q = query(
    collection(db, 'notifications', realUid(userId), 'items'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const notifications = snapshot.docs.map(doc => {
      const data = doc.data();
      const { title, type } = inferNotificationTitle(data.message);
      return {
        id: doc.id,
        ...data,
        title,
        type,
        time: formatNotificationTime(data.createdAt)
      };
    });
    callback(notifications);
  });
};

export const markNotificationRead = async (userId, notificationId) => {
  await updateDoc(doc(db, 'notifications', realUid(userId), 'items', notificationId), {
    read: true
  });
};
