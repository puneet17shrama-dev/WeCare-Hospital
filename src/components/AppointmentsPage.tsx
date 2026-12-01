import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Calendar,
  CheckCircle2,
  Clock,
  LogOut,
  MapPin,
  UserCheck,
  Video,
  XCircle,
} from 'lucide-react';
import { DEPARTMENTS, DOCTORS } from '../data/hospitalData';
import { Appointment, UserPrivateProfile } from '../types/hospital';
import { AuthPanel } from './AuthPanel';
import { DoctorAvatar } from './DoctorAvatar';

interface AppointmentsPageProps {
  authReady: boolean;
  currentUser: User | null;
  userProfile: UserPrivateProfile | null;
  appointments: Appointment[];
  onOpenBooking: () => void;
  onReschedule: (appointment: Appointment) => void;
  onCancelAppointment: (appointmentId: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onAuthSuccess: (user: User) => void;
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

export function AppointmentsPage({
  authReady,
  currentUser,
  userProfile,
  appointments,
  onOpenBooking,
  onReschedule,
  onCancelAppointment,
  onSignOut,
  onAuthSuccess,
}: AppointmentsPageProps) {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Confirmed' | 'Cancelled'>('all');

  const isVerifiedSignedIn = Boolean(currentUser && currentUser.emailVerified);

  const filtered = appointments.filter((appt) =>
    statusFilter === 'all' ? true : appt.status === statusFilter
  );

  const confirmedCount = appointments.filter((a) => a.status === 'Confirmed').length;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-medium text-teal-800">Patient Scheduling Portal</p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 text-balance"
                style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)' }}
              >
                Your upcoming & past appointments.
              </h1>
              <p className="text-base text-slate-600">
                Sign in to manage your WeCare Hospital profile, review booked visits, or reschedule
                appointment times.
              </p>
            </div>

            {isVerifiedSignedIn && (
              <button
                type="button"
                onClick={onOpenBooking}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Book New Appointment</span>
              </button>
            )}
          </div>

          {isVerifiedSignedIn && appointments.length > 0 && (
            <div
              className="mt-8 flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter appointments"
            >
              {(['all', 'Confirmed', 'Cancelled'] as const).map((tab) => {
                const active = statusFilter === tab;
                const count =
                  tab === 'all'
                    ? appointments.length
                    : appointments.filter((a) => a.status === tab).length;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {tab === 'all' ? 'All Visits' : tab} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {!authReady ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Checking your patient session...
            </div>
          ) : !isVerifiedSignedIn ? (
            <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Sign in to view your appointments
                </h2>
                <p className="text-sm text-slate-600">
                  Access your private patient profile and scheduled consultations.
                </p>
              </div>
              <AuthPanel currentUser={currentUser} onSuccess={onAuthSuccess} />
            </div>
          ) : (
            <>
              {/* Signed-In Patient Account Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-900">
                      {userProfile?.fullName || currentUser?.displayName || 'WeCare Patient'}
                    </div>
                    <div className="text-xs text-slate-500">
                      <span>{userProfile?.email || currentUser?.email}</span>
                      {userProfile?.phone && userProfile.phone !== '(000) 000-0000' && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{userProfile.phone}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg self-start sm:self-auto cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>

              {appointments.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 sm:p-14 text-center space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 text-teal-800 flex items-center justify-center mx-auto">
                    <Calendar className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    No appointments scheduled yet
                  </h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    Select any clinical department and physician to reserve an in-person or video
                    consultation slot at WeCare Hospital.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onOpenBooking}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                    >
                      Schedule First Appointment
                    </button>
                  </div>
                </div>
              ) : filtered.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <p className="font-display text-lg font-bold text-slate-900">
                    No {statusFilter.toLowerCase()} appointments
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="text-sm font-medium text-teal-800 hover:underline cursor-pointer"
                  >
                    Show all visits ({appointments.length})
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-xs font-medium text-slate-500 tabular-nums">
                    {confirmedCount} confirmed upcoming{' '}
                    {confirmedCount === 1 ? 'appointment' : 'appointments'}
                  </div>

                  {filtered.map((appt) => {
                    const dept = DEPARTMENTS.find((d) => d.id === appt.departmentId);
                    const doctor = DOCTORS.find((d) => d.id === appt.doctorId);
                    const isCancelled = appt.status === 'Cancelled';

                    return (
                      <article
                        key={appt.id}
                        className={`bg-white border rounded-xl p-6 transition-colors ${
                          isCancelled ? 'border-slate-200 opacity-75' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                          <div className="flex items-start gap-4">
                            {doctor && <DoctorAvatar doctor={doctor} variant="compact" />}

                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono font-medium text-slate-500 tabular-nums">
                                  Ref #{appt.referenceCode}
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

                              <h2 className="font-display text-lg font-bold text-slate-900">
                                {doctor?.name ?? 'Specialist Consultation'}
                              </h2>

                              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600 pt-1">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
                                  <span className="tabular-nums">
                                    {formatReadableDate(appt.dateISO)}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-slate-400" aria-hidden="true" />
                                  <span className="font-mono text-xs tabular-nums">
                                    {appt.timeSlot}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  {appt.visitType === 'Video Consultation' ? (
                                    <Video className="w-4 h-4 text-slate-400" aria-hidden="true" />
                                  ) : (
                                    <MapPin className="w-4 h-4 text-slate-400" aria-hidden="true" />
                                  )}
                                  <span>
                                    {appt.visitType === 'Video Consultation'
                                      ? 'Video Consultation'
                                      : doctor?.clinicRoom}
                                  </span>
                                </span>
                              </div>

                              <div className="pt-2 text-xs text-slate-500">
                                <span>Patient: {appt.patientName}</span>
                                <span aria-hidden="true"> · </span>
                                <span className="tabular-nums">{appt.patientPhone}</span>
                                {appt.reason && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span>Reason: {appt.reason}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {!isCancelled && (
                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onReschedule(appt)}
                                className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                              >
                                Reschedule
                              </button>

                              {confirmCancelId === appt.id ? (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={cancellingId === appt.id}
                                    onClick={async () => {
                                      setCancellingId(appt.id);
                                      try {
                                        await onCancelAppointment(appt.id);
                                        setConfirmCancelId(null);
                                      } finally {
                                        setCancellingId(null);
                                      }
                                    }}
                                    className="px-3 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                                  >
                                    {cancellingId === appt.id ? 'Cancelling...' : 'Confirm Cancel'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelId(null)}
                                    className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                                  >
                                    Keep
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(appt.id)}
                                  className="px-3.5 py-2 text-xs font-medium text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
