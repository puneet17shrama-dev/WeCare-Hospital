import { useEffect, useMemo, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { DEPARTMENTS, DOCTORS } from '../data/hospitalData';
import { ApiRequestError, apiRequest } from '../lib/api';
import { auth, googleProvider } from '../lib/firebase';
import {
  subscribeToAllAppointments,
  updateAppointmentStatus,
} from '../services/hospitalFirestore';
import { Appointment, AppointmentStatus, DepartmentId } from '../types/hospital';
import { DoctorAvatar } from './DoctorAvatar';

interface AdminPortalPageProps {
  currentUser: User | null;
  authReady: boolean;
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onOpenAdminNewBooking: () => void;
  onOpenAdminEditBooking: (appointment: Appointment) => void;
}

function formatReadableDate(dateISO: string): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AdminPortalPage({
  currentUser,
  authReady,
  adminToken,
  onSetAdminToken,
  onOpenAdminNewBooking,
  onOpenAdminEditBooking,
}: AdminPortalPageProps) {
  const [adminStatusLoading, setAdminStatusLoading] = useState(true);
  const [passcodeConfigured, setPasscodeConfigured] = useState<boolean>(true);
  const [authMode, setAuthMode] = useState<'env' | 'memory' | 'unconfigured'>('env');
  const [expectedAdminEmail, setExpectedAdminEmail] = useState<string>('puneet17shrama@gmail.com');
  const [backendStatusError, setBackendStatusError] = useState('');

  const [emailInput, setEmailInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]);
  const [appointmentsError, setAppointmentsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<'all' | DepartmentId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const isFirebaseAdmin = Boolean(
    currentUser &&
      currentUser.emailVerified &&
      currentUser.email?.toLowerCase() === expectedAdminEmail.toLowerCase()
  );

  // Check server admin passcode status and verify existing in-memory token if present
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        setBackendStatusError('');
        const data = await apiRequest<{
          configured: boolean;
          mode?: 'env' | 'memory' | 'unconfigured';
          adminEmail: string;
        }>('/api/admin/status');

        if (active) {
          setPasscodeConfigured(data.configured);
          setAuthMode(data.mode ?? (data.configured ? 'env' : 'unconfigured'));
          setExpectedAdminEmail(data.adminEmail);
          setEmailInput((prev) => prev || data.adminEmail);
        }

        if (adminToken) {
          try {
            await apiRequest<{ authenticated: boolean }>('/api/admin/session', {
              headers: { Authorization: `Bearer ${adminToken}` },
            });
          } catch (sessionErr) {
            if (active && sessionErr instanceof ApiRequestError && sessionErr.status === 401) {
              onSetAdminToken(null);
            }
          }
        }
      } catch (err) {
        if (active) {
          setBackendStatusError(
            err instanceof Error
              ? err.message
              : 'Unable to reach the admin authentication backend.'
          );
        }
      } finally {
        if (active) setAdminStatusLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [adminToken, onSetAdminToken]);

  // Subscribe to all hospital bookings only when BOTH server passcode and Firebase admin identity are verified
  useEffect(() => {
    if (!authReady || !adminToken || !isFirebaseAdmin) {
      setAllAppointments([]);
      return;
    }

    setAppointmentsError('');
    const unsubscribe = subscribeToAllAppointments(
      (items) => {
        setAllAppointments(items);
      },
      (err) => {
        setAppointmentsError(err.message);
      }
    );

    return () => unsubscribe();
  }, [authReady, adminToken, isFirebaseAdmin]);

  const handleServerPasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const cleanEmail = emailInput.trim().toLowerCase();
    const cleanPasscode = passcodeInput.trim();

    if (cleanEmail !== expectedAdminEmail.toLowerCase()) {
      setAuthError(`Only the designated admin email (${expectedAdminEmail}) is permitted.`);
      return;
    }

    if (!passcodeConfigured) {
      if (cleanPasscode.length < 4) {
        setAuthError('Choose an admin passcode of at least 4 characters.');
        return;
      }
      if (cleanPasscode !== confirmPasscodeInput.trim()) {
        setAuthError('Passcodes do not match.');
        return;
      }
    } else if (!cleanPasscode) {
      setAuthError('Enter your admin passcode.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = passcodeConfigured ? '/api/admin/login' : '/api/admin/setup';
      const data = await apiRequest<{ token?: string; error?: string }>(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, passcode: cleanPasscode }),
      });
      if (!data.token) {
        setAuthError(data.error || 'Admin verification failed.');
        return;
      }
      setPasscodeConfigured(true);
      setBackendStatusError('');
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      onSetAdminToken(data.token);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to reach server authentication endpoint.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFirebaseAdminSignIn = async () => {
    setAuthError('');
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.email?.toLowerCase() !== expectedAdminEmail.toLowerCase()) {
        await signOut(auth);
        setAuthError(
          `Signed-in account (${cred.user.email}) is not authorized. Please sign in as ${expectedAdminEmail}.`
        );
      }
    } catch {
      setAuthError('Google sign-in was cancelled or failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (appointmentId: string, nextStatus: AppointmentStatus) => {
    setBusyId(appointmentId);
    try {
      await updateAppointmentStatus(appointmentId, nextStatus);
    } finally {
      setBusyId(null);
    }
  };

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allAppointments.filter((appt) => {
      if (departmentFilter !== 'all' && appt.departmentId !== departmentFilter) return false;
      if (statusFilter !== 'all' && appt.status !== statusFilter) return false;
      if (!q) return true;
      const doc = DOCTORS.find((d) => d.id === appt.doctorId);
      const dept = DEPARTMENTS.find((d) => d.id === appt.departmentId);
      return (
        appt.referenceCode.toLowerCase().includes(q) ||
        appt.patientName.toLowerCase().includes(q) ||
        appt.patientEmail.toLowerCase().includes(q) ||
        appt.patientPhone.toLowerCase().includes(q) ||
        (doc?.name.toLowerCase().includes(q) ?? false) ||
        (dept?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allAppointments, departmentFilter, statusFilter, searchQuery]);

  const confirmedCount = allAppointments.filter((a) => a.status === 'Confirmed').length;
  const cancelledCount = allAppointments.filter((a) => a.status === 'Cancelled').length;

  const isFullyUnlocked = Boolean(adminToken && isFirebaseAdmin);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="text-xs font-medium text-teal-800">
                WeCare Hospital · Restricted Operations Portal
              </div>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 text-balance"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
              >
                Admin Booking Management
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
                Centralized console for authorized hospital administrators to review every patient
                booking, reschedule or update statuses, and register walk-in appointments.
              </p>
            </div>

            {isFullyUnlocked && (
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onOpenAdminNewBooking}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add New Booking</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetAdminToken(null)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Lock Portal</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-10 lg:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {adminStatusLoading || !authReady ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Verifying administrator portal status...
            </div>
          ) : !isFullyUnlocked ? (
            <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Administrator Sign In
                  </h2>
                  <p className="text-xs text-slate-500">
                    Restricted to {expectedAdminEmail}
                  </p>
                </div>
              </div>

              {(authError || backendStatusError) && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError || backendStatusError}</span>
                </div>
              )}

              {/* Step 1: Server Passcode Verification (or First-Run Claim if ADMIN_PASSCODE unset) */}
              {!adminToken ? (
                <form onSubmit={handleServerPasscodeSubmit} noValidate className="space-y-4">
                  {!passcodeConfigured && !backendStatusError && (
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                      First-run setup: Set your admin portal passcode below (or configure{' '}
                      <code className="font-mono">ADMIN_PASSCODE</code> in backend environment
                      variables).
                    </div>
                  )}
                  {passcodeConfigured && authMode === 'memory' && !backendStatusError && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                      Running with an in-memory passcode. Configure{' '}
                      <code className="font-mono">ADMIN_PASSCODE</code> on your backend host for
                      persistence across restarts.
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="admin-email"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Admin Email
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder={expectedAdminEmail}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-passcode"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {passcodeConfigured ? 'Admin Passcode' : 'Create Admin Passcode'}
                    </label>
                    <input
                      id="admin-passcode"
                      type="password"
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Enter passcode"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                    />
                  </div>

                  {!passcodeConfigured && (
                    <div>
                      <label
                        htmlFor="admin-passcode-confirm"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Confirm Admin Passcode
                      </label>
                      <input
                        id="admin-passcode-confirm"
                        type="password"
                        value={confirmPasscodeInput}
                        onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                        placeholder="Re-enter passcode"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {submitting
                        ? 'Verifying...'
                        : passcodeConfigured
                        ? 'Verify Admin Passcode'
                        : 'Save Passcode & Continue'}
                    </span>
                  </button>
                </form>
              ) : (
                /* Step 2: Verify Firebase Admin Identity for Database Access */
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Server passcode verified</span>
                  </div>

                  {currentUser && !isFirebaseAdmin ? (
                    <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                      <p>
                        Currently signed in to Firebase as{' '}
                        <span className="font-semibold">{currentUser.email}</span>. Database
                        admin access requires signing in as{' '}
                        <span className="font-semibold">{expectedAdminEmail}</span>.
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Complete sign-in with your verified Google account ({expectedAdminEmail})
                      to load and manage hospital bookings from Firestore.
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleFirebaseAdminSignIn}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {submitting
                        ? 'Connecting...'
                        : `Sign in with Google (${expectedAdminEmail})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetAdminToken(null)}
                    className="w-full text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Lock & return
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              {/* 4-Column Operational Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Total Bookings</div>
                  <div className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-1">
                    {allAppointments.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Confirmed Visits</div>
                  <div className="font-display text-3xl font-bold text-teal-800 tabular-nums mt-1">
                    {confirmedCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Cancelled Visits</div>
                  <div className="font-display text-3xl font-bold text-slate-700 tabular-nums mt-1">
                    {cancelledCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Active Admin</div>
                  <div className="text-sm font-semibold text-slate-900 truncate mt-2">
                    {currentUser?.email}
                  </div>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search patient, ref #, phone, doctor..."
                    aria-label="Search bookings"
                    className="w-full pl-10 pr-9 py-2 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Filter by department"
                    value={departmentFilter}
                    onChange={(e) =>
                      setDepartmentFilter(e.target.value as 'all' | DepartmentId)
                    }
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-teal-700"
                  >
                    <option value="all">All Departments</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>

                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                    {(['all', 'Confirmed', 'Cancelled'] as const).map((status) => {
                      const active = statusFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {status === 'all' ? 'All' : status}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {appointmentsError && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {appointmentsError}
                </div>
              )}

              {/* Bookings List */}
              {filteredAppointments.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                  <p className="font-display text-lg font-bold text-slate-900">
                    {allAppointments.length === 0
                      ? 'No bookings recorded yet'
                      : 'No bookings match the selected filters'}
                  </p>
                  <p className="text-sm text-slate-500">
                    Add a walk-in or phone appointment directly using the button below.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onOpenAdminNewBooking}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Add New Booking</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-slate-500 tabular-nums">
                    Showing {filteredAppointments.length} of {allAppointments.length} bookings
                  </div>

                  {filteredAppointments.map((appt) => {
                    const dept = DEPARTMENTS.find((d) => d.id === appt.departmentId);
                    const doctor = DOCTORS.find((d) => d.id === appt.doctorId);
                    const isCancelled = appt.status === 'Cancelled';
                    const isBusy = busyId === appt.id;

                    return (
                      <article
                        key={appt.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          {doctor && <DoctorAvatar doctor={doctor} variant="compact" />}

                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono font-semibold text-slate-600 tabular-nums">
                                #{appt.referenceCode}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className="font-medium text-teal-800">{dept?.name}</span>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  isCancelled ? 'text-slate-500' : 'text-emerald-700'
                                }`}
                              >
                                {isCancelled ? (
                                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>{appt.status}</span>
                              </span>
                            </div>

                            <div className="font-display text-base font-bold text-slate-900">
                              {appt.patientName}{' '}
                              <span className="font-sans text-xs font-normal text-slate-500">
                                ({appt.patientEmail} ·{' '}
                                <span className="tabular-nums">{appt.patientPhone}</span>)
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-0.5">
                              <span className="font-medium text-slate-800">
                                {doctor?.name ?? appt.doctorId}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                {formatReadableDate(appt.dateISO)}
                              </span>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                {appt.timeSlot}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                {appt.visitType === 'Video Consultation' ? (
                                  <Video className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                ) : (
                                  <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                )}
                                {appt.visitType}
                              </span>
                            </div>

                            {appt.reason && (
                              <div className="text-xs text-slate-500 pt-0.5">
                                Notes: {appt.reason}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onOpenAdminEditBooking(appt)}
                            className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            Edit / Reschedule
                          </button>

                          {isCancelled ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStatusChange(appt.id, 'Confirmed')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-teal-800 border border-teal-200 hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Restore</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStatusChange(appt.id, 'Cancelled')}
                              className="px-3.5 py-2 text-xs font-medium text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              Cancel Booking
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
