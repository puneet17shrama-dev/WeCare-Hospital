import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Appointment, AppointmentStatus, UserPrivateProfile } from '../types/hospital';

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function timestampToISO(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

const inflightProfileSync = new Map<string, Promise<UserPrivateProfile>>();

export async function syncUserProfile(
  user: User,
  overrides?: { fullName?: string; phone?: string }
): Promise<UserPrivateProfile> {
  if (!overrides) {
    const active = inflightProfileSync.get(user.uid);
    if (active) return active;
  }

  const run = (async (): Promise<UserPrivateProfile> => {
    const userRef = doc(db, 'users', user.uid);
    const privateRef = doc(db, 'users', user.uid, 'private', 'info');

    let existingUser = false;
    let existingPrivateData: Partial<UserPrivateProfile> | null = null;

    try {
      const [userSnap, privateSnap] = await Promise.all([
        getDoc(userRef),
        getDoc(privateRef),
      ]);
      existingUser = userSnap.exists();
      if (privateSnap.exists()) {
        existingPrivateData = privateSnap.data() as Partial<UserPrivateProfile>;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }

    const resolvedName = clampString(
      overrides?.fullName ||
        existingPrivateData?.fullName ||
        user.displayName ||
        user.email?.split('@')[0] ||
        'WeCare Patient',
      100
    );
    const safeName = resolvedName.length >= 2 ? resolvedName : 'WeCare Patient';

    const resolvedEmail = clampString(
      user.email || existingPrivateData?.email || 'patient@wecarehospital.org',
      160
    );

    const resolvedPhone = clampString(
      overrides?.phone || existingPrivateData?.phone || '(000) 000-0000',
      30
    );
    const safePhone = resolvedPhone.length >= 7 ? resolvedPhone : '(000) 000-0000';

    try {
      if (!existingUser) {
        await setDoc(userRef, {
          uid: user.uid,
          displayName: safeName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName: safeName,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }

    try {
      if (!existingPrivateData) {
        await setDoc(privateRef, {
          uid: user.uid,
          fullName: safeName,
          email: resolvedEmail,
          phone: safePhone,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(privateRef, {
          fullName: safeName,
          email: resolvedEmail,
          phone: safePhone,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/private/info`);
    }

    return {
      uid: user.uid,
      fullName: safeName,
      email: resolvedEmail,
      phone: safePhone,
    };
  })();

  if (!overrides) {
    inflightProfileSync.set(user.uid, run);
  }

  try {
    return await run;
  } finally {
    if (!overrides) {
      inflightProfileSync.delete(user.uid);
    }
  }
}

async function ensureUserDocExists(user: User): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const safeName = clampString(user.displayName || user.email?.split('@')[0] || 'WeCare Admin', 100);
      await setDoc(userRef, {
        uid: user.uid,
        displayName: safeName.length >= 1 ? safeName : 'WeCare Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function getUserPrivateProfile(uid: string): Promise<UserPrivateProfile | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid || uid),
      fullName: String(data.fullName || ''),
      email: String(data.email || ''),
      phone: String(data.phone || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function mapAppointmentSnapshotDocs(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>
): Appointment[] {
  const list: Appointment[] = docs.map((docSnap) => {
    const d = docSnap.data();
    return {
      id: String(d.id || docSnap.id),
      userId: String(d.userId || ''),
      referenceCode: String(d.referenceCode || 'WC-0000'),
      departmentId: d.departmentId as Appointment['departmentId'],
      doctorId: String(d.doctorId || ''),
      dateISO: String(d.dateISO || ''),
      timeSlot: String(d.timeSlot || ''),
      visitType: d.visitType as Appointment['visitType'],
      patientName: String(d.patientName || ''),
      patientPhone: String(d.patientPhone || ''),
      patientEmail: String(d.patientEmail || ''),
      reason: String(d.reason || ''),
      status: d.status as Appointment['status'],
      createdAt: timestampToISO(d.createdAt),
    };
  });
  list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return list;
}

export function subscribeToUserAppointments(
  uid: string,
  onAppointments: (items: Appointment[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'appointments';
  const q = query(collection(db, path), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      onAppointments(mapAppointmentSnapshotDocs(snapshot.docs));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeToAllAppointments(
  onAppointments: (items: Appointment[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'appointments';
  const colRef = collection(db, path);

  return onSnapshot(
    colRef,
    (snapshot) => {
      onAppointments(mapAppointmentSnapshotDocs(snapshot.docs));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createFirestoreAppointment(
  user: User,
  data: Omit<Appointment, 'id' | 'userId' | 'referenceCode' | 'status' | 'createdAt'>,
  options?: { isAdminWalkIn?: boolean }
): Promise<Appointment> {
  if (options?.isAdminWalkIn) {
    await ensureUserDocExists(user);
  } else {
    await syncUserProfile(user, {
      fullName: data.patientName,
      phone: data.patientPhone,
    });
  }

  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const appointmentId = `appt_${Date.now()}_${randomNum}`;
  const referenceCode = `WC-${randomNum}`;
  const path = `appointments/${appointmentId}`;

  const payload = {
    id: appointmentId,
    userId: user.uid,
    referenceCode,
    departmentId: data.departmentId,
    doctorId: clampString(data.doctorId, 80),
    dateISO: clampString(data.dateISO, 10),
    timeSlot: clampString(data.timeSlot, 10),
    visitType: data.visitType,
    patientName: clampString(data.patientName, 100),
    patientPhone: clampString(data.patientPhone, 30),
    patientEmail: clampString(data.patientEmail, 160),
    reason: clampString(data.reason || '', 300),
    status: 'Confirmed' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'appointments', appointmentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: appointmentId,
    userId: user.uid,
    referenceCode,
    departmentId: data.departmentId,
    doctorId: payload.doctorId,
    dateISO: payload.dateISO,
    timeSlot: payload.timeSlot,
    visitType: payload.visitType,
    patientName: payload.patientName,
    patientPhone: payload.patientPhone,
    patientEmail: payload.patientEmail,
    reason: payload.reason,
    status: 'Confirmed',
    createdAt: new Date().toISOString(),
  };
}

export async function rescheduleFirestoreAppointment(
  appointmentId: string,
  data: Omit<Appointment, 'id' | 'userId' | 'referenceCode' | 'status' | 'createdAt'>
): Promise<void> {
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      departmentId: data.departmentId,
      doctorId: clampString(data.doctorId, 80),
      dateISO: clampString(data.dateISO, 10),
      timeSlot: clampString(data.timeSlot, 10),
      visitType: data.visitType,
      patientName: clampString(data.patientName, 100),
      patientPhone: clampString(data.patientPhone, 30),
      patientEmail: clampString(data.patientEmail, 160),
      reason: clampString(data.reason || '', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatus
): Promise<void> {
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelFirestoreAppointment(appointmentId: string): Promise<void> {
  return updateAppointmentStatus(appointmentId, 'Cancelled');
}
