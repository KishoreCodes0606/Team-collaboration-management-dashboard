import { auth, db } from './firebase';
import {
  collection, doc, onSnapshot, getDoc, serverTimestamp,
  query, orderBy, where, writeBatch, arrayUnion
} from 'firebase/firestore';
import { writeAuditLog } from './auditService';

// Team-scoped task subscription. Rules only allow reading your own team's tasks
// (super user sees everything), so non-super queries carry the teamId constraint.
export const subscribeTasks = ({ role, uid, teamId }, callback) => {
  let q;
  if (role === 'super_user') {
    q = query(collection(db, 'tasks'), orderBy('updatedAt', 'desc'));
  } else if (role === 'project_manager') {
    q = query(collection(db, 'tasks'), where('teamId', '==', teamId || ''), orderBy('updatedAt', 'desc'));
  } else {
    // Members see only their own team's tasks. Filtering on BOTH teamId and
    // assignedTo also satisfies the rules engine's list validation (the read
    // rule references resource.data.teamId, so the query must constrain it).
    q = query(collection(db, 'tasks'), where('teamId', '==', teamId || ''), where('assignedTo', '==', uid), orderBy('updatedAt', 'desc'));
  }

  return onSnapshot(q, (snapshot) => {
    const tasks = snapshot.docs.map(doc => {
      const data = doc.data();
      let uiStatus = data.status;
      if (data.status === 'not_started') uiStatus = 'Not Started';
      else if (data.status === 'in_progress') uiStatus = 'In Progress';
      else if (data.status === 'under_review') uiStatus = 'Under Review';
      else if (data.status === 'completed') uiStatus = 'Completed';
      else if (data.status === 'Not Started') uiStatus = 'Not Started'; // fallback

      return {
        id: doc.id,
        ...data,
        status: uiStatus,
        rating: data.review?.stars || null,
        managerFeedback: data.review?.comment || null,
        submissionNotes: data.submission?.content || '',
        files: data.submission?.attachments || []
      };
    });
    callback(tasks);
  });
};

export const createTask = async (taskData) => {
  const batch = writeBatch(db);
  const taskRef = doc(collection(db, 'tasks'));
  batch.set(taskRef, {
    ...taskData,
    status: 'not_started',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  // side-effect: activity entry (replaces the onTaskWrite trigger — Cloud
  // Functions need the paid Blaze plan, so the client writes it in the same batch)
  const activityRef = doc(collection(db, 'activities'));
  batch.set(activityRef, {
    actorUid: taskData.assignedBy || 'system',
    type: 'task_created',
    taskId: taskRef.id,
    teamId: taskData.teamId || '',
    message: `Task created: ${taskData.title || taskRef.id}`,
    createdAt: serverTimestamp()
  });
  await batch.commit();
};

export const updateTaskStatus = async (taskId, newStatus) => {
  const batch = writeBatch(db);
  const taskRef = doc(db, 'tasks', taskId);
  const taskSnap = await getDoc(taskRef);
  const teamId = taskSnap.exists() ? taskSnap.data().teamId : '';
  batch.update(taskRef, {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });
  const activityRef = doc(collection(db, 'activities'));
  batch.set(activityRef, {
    actorUid: auth.currentUser?.uid || 'system',
    type: 'task_status_changed',
    taskId,
    teamId: teamId || '',
    message: `Task status changed to ${newStatus}`,
    createdAt: serverTimestamp()
  });
  await batch.commit();
  await writeAuditLog('task_action', `Task ${taskId} status changed to ${newStatus}`);
};

export const submitTask = async (taskId, submissionNotes, blockers, files) => {
  // Read the task FIRST — the teamId for the activity entry and the assigner
  // for the notification both come from this doc (previously referenced before
  // it was fetched, which threw a TDZ ReferenceError on every submission).
  const taskRef = doc(db, 'tasks', taskId);
  const taskSnap = await getDoc(taskRef);
  const taskData = taskSnap.exists() ? taskSnap.data() : null;

  const batch = writeBatch(db);
  batch.update(taskRef, {
    status: 'under_review', // snake_case per 02_DATA_MODELS.md — UI mapping happens in subscribeTasks
    submission: {
      content: submissionNotes || '',
      attachments: files || [],
      submittedAt: serverTimestamp()
    },
    blockers: blockers ? [{ text: blockers, reportedAt: serverTimestamp() }] : [],
    updatedAt: serverTimestamp(),
  });

  const activityRef = doc(collection(db, 'activities'));
  batch.set(activityRef, {
    actorUid: auth.currentUser?.uid || 'system',
    type: 'task_submitted',
    taskId,
    teamId: taskData?.teamId || '',
    message: `Task submitted for review`,
    createdAt: serverTimestamp()
  });

  // notify the manager who assigned the task (replaces the onTaskWrite trigger)
  if (taskData?.assignedBy) {
    const notifRef = doc(collection(db, 'notifications', taskData.assignedBy, 'items'));
    batch.set(notifRef, {
      message: `Task ${taskData.title || taskId} has been submitted for review.`,
      read: false,
      relatedTaskId: taskId,
      createdAt: serverTimestamp()
    });
  }

  await batch.commit();
};

// Manager review + rating — direct batched write (replaces the
// tasksReviewAndRate callable). Rules enforce that only managers can update a
// task's review, and only append to the assignee's ratingHistory.
export const reviewAndRate = async (taskId, stars, comment) => {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) throw new Error('Must be logged in');

  const taskRef = doc(db, 'tasks', taskId);
  const taskSnap = await getDoc(taskRef);
  if (!taskSnap.exists()) throw new Error('Task not found');
  const taskData = taskSnap.data();
  const assignee = taskData.assignedTo;

  const batch = writeBatch(db);
  batch.update(taskRef, {
    status: 'completed',
    review: {
      stars,
      comment: comment || '',
      reviewedBy: actorUid,
      reviewedAt: new Date() // plain Date: serverTimestamp() is invalid inside arrayUnion
    },
    updatedAt: serverTimestamp(),
  });

  if (assignee) {
    const memberRef = doc(db, 'teamMembers', assignee);
    batch.update(memberRef, {
      ratingHistory: arrayUnion({
        taskId,
        stars,
        ratedBy: actorUid,
        ratedAt: new Date()
      }),
      updatedAt: serverTimestamp()
    });
  }

  const activityRef = doc(collection(db, 'activities'));
  batch.set(activityRef, {
    actorUid,
    type: 'task_reviewed',
    taskId,
    teamId: taskData.teamId || '',
    message: `Rated task ${taskData.title || taskId} with ${stars} stars.`,
    createdAt: serverTimestamp()
  });

  if (assignee) {
    const notifRef = doc(collection(db, 'notifications', assignee, 'items'));
    batch.set(notifRef, {
      message: `Your task ${taskData.title || taskId} was reviewed and received ${stars} stars.`,
      read: false,
      relatedTaskId: taskId,
      createdAt: serverTimestamp()
    });
  }

  await batch.commit();
  return { success: true };
};

export const deleteTask = async (taskId) => {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) throw new Error('Must be logged in');

  const taskRef = doc(db, 'tasks', taskId);
  const taskSnap = await getDoc(taskRef);
  if (!taskSnap.exists()) throw new Error('Task not found');
  const taskData = taskSnap.data();
  const teamId = taskData.teamId || '';

  const batch = writeBatch(db);
  batch.delete(taskRef);

  const activityRef = doc(collection(db, 'activities'));
  batch.set(activityRef, {
    actorUid,
    type: 'task_deleted',
    taskId,
    teamId,
    message: `Task deleted: ${taskData.title || taskId}`,
    createdAt: serverTimestamp()
  });

  await batch.commit();
  await writeAuditLog('task_action', `Task ${taskId} deleted`);
};
