import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AboutPage } from './components/AboutPage';
import { AdminPortalPage } from './components/AdminPortalPage';
import { AppointmentsPage } from './components/AppointmentsPage';
import { AuthModal } from './components/AuthModal';
import { BookingModal } from './components/BookingModal';
import { DepartmentsPage } from './components/DepartmentsPage';
import { DoctorProfileModal } from './components/DoctorProfileModal';
import { DoctorsPage } from './components/DoctorsPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { LoginPage } from './components/LoginPage';
import { Navbar } from './components/Navbar';
import { auth } from './lib/firebase';
import {
  cancelFirestoreAppointment,
  createFirestoreAppointment,
  getUserPrivateProfile,
  rescheduleFirestoreAppointment,
  subscribeToUserAppointments,
  syncUserProfile,
} from './services/hospitalFirestore';
import {
  Appointment,
  DepartmentId,
  Doctor,
  PageRoute,
  UserPrivateProfile,
} from './types/hospital';

interface PendingBookingIntent {
  departmentId?: DepartmentId;
  doctor?: Doctor | null;
  reschedule?: Appointment | null;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<DepartmentId>('cardiology');

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserPrivateProfile | null>(null);

  // In-memory admin Bearer token (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingIntent, setPendingIntent] = useState<PendingBookingIntent | null>(null);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingDepartmentId, setBookingDepartmentId] = useState<DepartmentId | undefined>(undefined);
  const [bookingDoctor, setBookingDoctor] = useState<Doctor | null>(null);
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null);
  const [bookingAsAdmin, setBookingAsAdmin] = useState(false);

  const [profileDoctor, setProfileDoctor] = useState<Doctor | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      if (!user || !user.emailVerified) {
        setUserProfile(null);
        setAppointments([]);
        return;
      }

      void (async () => {
        try {
          const existing = await getUserPrivateProfile(user.uid);
          if (existing) {
            setUserProfile(existing);
          } else {
            const synced = await syncUserProfile(user);
            setUserProfile(synced);
          }
        } catch {
          // Handled via structured handleFirestoreError
        }
      })();
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.emailVerified) {
      return;
    }

    const unsubscribe = subscribeToUserAppointments(
      currentUser.uid,
      (items) => {
        setAppointments(items);
      },
      (err) => {
        console.error('Appointment subscription error:', err.message);
      }
    );

    return () => unsubscribe();
  }, [authReady, currentUser]);

  const launchBookingIntent = (intent: PendingBookingIntent, adminMode = false) => {
    setBookingAsAdmin(adminMode);
    setReschedulingAppointment(intent.reschedule ?? null);
    setBookingDoctor(intent.doctor ?? null);
    setBookingDepartmentId(intent.departmentId);
    setBookingModalOpen(true);
  };

  const requireAuthThenBook = (intent: PendingBookingIntent) => {
    if (!currentUser || !currentUser.emailVerified) {
      setPendingIntent(intent);
      setAuthModalOpen(true);
      return;
    }
    launchBookingIntent(intent, false);
  };

  const openBooking = (departmentId?: DepartmentId) => {
    requireAuthThenBook({ departmentId, doctor: null, reschedule: null });
  };

  const openBookingWithDoctor = (doctor: Doctor) => {
    requireAuthThenBook({
      departmentId: doctor.departmentId,
      doctor,
      reschedule: null,
    });
  };

  const openReschedule = (appointment: Appointment) => {
    requireAuthThenBook({
      departmentId: appointment.departmentId,
      doctor: null,
      reschedule: appointment,
    });
  };

  const openAdminNewBooking = () => {
    launchBookingIntent({ departmentId: 'cardiology', doctor: null, reschedule: null }, true);
  };

  const openAdminEditBooking = (appointment: Appointment) => {
    launchBookingIntent(
      { departmentId: appointment.departmentId, doctor: null, reschedule: appointment },
      true
    );
  };

  const handleAuthSuccess = async (user: User) => {
    setCurrentUser(user);
    try {
      const profile = await getUserPrivateProfile(user.uid);
      if (profile) {
        setUserProfile(profile);
      } else {
        const synced = await syncUserProfile(user);
        setUserProfile(synced);
      }
    } catch {
      // Errors logged by handleFirestoreError
    }

    setAuthModalOpen(false);
    if (pendingIntent) {
      const intent = pendingIntent;
      setPendingIntent(null);
      launchBookingIntent(intent, false);
    }
  };

  const handleConfirmBooking = async (
    data: Omit<Appointment, 'id' | 'userId' | 'referenceCode' | 'status' | 'createdAt'>,
    rescheduleId?: string
  ): Promise<Appointment> => {
    if (!currentUser || !currentUser.emailVerified) {
      throw new Error('Authentication required before booking.');
    }

    if (rescheduleId) {
      await rescheduleFirestoreAppointment(rescheduleId, data);
      const existing = appointments.find((a) => a.id === rescheduleId);
      return {
        ...data,
        id: rescheduleId,
        userId: existing?.userId ?? currentUser.uid,
        referenceCode: existing?.referenceCode ?? 'WC-0000',
        status: existing?.status ?? 'Confirmed',
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
    }

    return await createFirestoreAppointment(currentUser, data, {
      isAdminWalkIn: bookingAsAdmin,
    });
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    await cancelFirestoreAppointment(appointmentId);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAppointments([]);
    setUserProfile(null);
    setAdminToken(null);
  };

  const handleNavigateToDepartment = (deptId: DepartmentId) => {
    setSelectedDepartmentId(deptId);
    setCurrentPage('departments');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isSignedInVerified = Boolean(currentUser && currentUser.emailVerified);
  const activeAppointmentCount = appointments.filter((a) => a.status === 'Confirmed').length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onOpenBooking={() => openBooking()}
        appointmentCount={activeAppointmentCount}
        isSignedIn={isSignedInVerified}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            onNavigate={setCurrentPage}
            onSelectDepartment={handleNavigateToDepartment}
            onBookWithDoctor={openBookingWithDoctor}
            onViewDoctorProfile={setProfileDoctor}
            onOpenBooking={openBooking}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage onNavigate={setCurrentPage} onOpenBooking={() => openBooking()} />
        )}

        {currentPage === 'departments' && (
          <DepartmentsPage
            selectedDepartmentId={selectedDepartmentId}
            onSelectDepartment={setSelectedDepartmentId}
            onBookWithDoctor={openBookingWithDoctor}
            onOpenBooking={openBooking}
            onViewDoctorProfile={setProfileDoctor}
          />
        )}

        {currentPage === 'doctors' && (
          <DoctorsPage
            onBookWithDoctor={openBookingWithDoctor}
            onViewDoctorProfile={setProfileDoctor}
          />
        )}

        {currentPage === 'appointments' && (
          <AppointmentsPage
            authReady={authReady}
            currentUser={currentUser}
            userProfile={userProfile}
            appointments={appointments}
            onOpenBooking={() => openBooking()}
            onReschedule={openReschedule}
            onCancelAppointment={handleCancelAppointment}
            onSignOut={handleSignOut}
            onAuthSuccess={handleAuthSuccess}
          />
        )}

        {currentPage === 'login' && (
          <LoginPage
            authReady={authReady}
            currentUser={currentUser}
            userProfile={userProfile}
            onAuthSuccess={handleAuthSuccess}
            onSignOut={handleSignOut}
            onNavigate={setCurrentPage}
            onOpenBooking={() => openBooking()}
            onProfileUpdated={setUserProfile}
          />
        )}

        {currentPage === 'admin' && (
          <AdminPortalPage
            currentUser={currentUser}
            authReady={authReady}
            adminToken={adminToken}
            onSetAdminToken={setAdminToken}
            onOpenAdminNewBooking={openAdminNewBooking}
            onOpenAdminEditBooking={openAdminEditBooking}
          />
        )}
      </main>

      <Footer
        onNavigate={setCurrentPage}
        onSelectDepartment={handleNavigateToDepartment}
        onOpenBooking={() => openBooking()}
      />

      <AuthModal
        isOpen={authModalOpen}
        currentUser={currentUser}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingIntent(null);
        }}
        onAuthenticated={handleAuthSuccess}
      />

      <BookingModal
        isOpen={bookingModalOpen}
        onClose={() => {
          setBookingModalOpen(false);
          setBookingAsAdmin(false);
        }}
        initialDepartmentId={bookingDepartmentId}
        initialDoctor={bookingDoctor}
        reschedulingAppointment={reschedulingAppointment}
        existingAppointments={appointments}
        userProfile={userProfile}
        isAdminMode={bookingAsAdmin}
        onConfirmBooking={handleConfirmBooking}
        onViewAppointments={() => {
          setCurrentPage(bookingAsAdmin ? 'admin' : 'appointments');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <DoctorProfileModal
        doctor={profileDoctor}
        onClose={() => setProfileDoctor(null)}
        onBookWithDoctor={openBookingWithDoctor}
      />
    </div>
  );
}
