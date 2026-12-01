import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, MapPin, Video, X } from 'lucide-react';
import { DEPARTMENTS, DOCTORS, TIME_SLOTS } from '../data/hospitalData';
import {
  Appointment,
  DepartmentId,
  Doctor,
  UserPrivateProfile,
  VisitType,
} from '../types/hospital';
import { DoctorAvatar } from './DoctorAvatar';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDepartmentId?: DepartmentId;
  initialDoctor?: Doctor | null;
  reschedulingAppointment?: Appointment | null;
  existingAppointments: Appointment[];
  userProfile?: UserPrivateProfile | null;
  isAdminMode?: boolean;
  onConfirmBooking: (
    appointmentData: Omit<
      Appointment,
      'id' | 'userId' | 'referenceCode' | 'status' | 'createdAt'
    >,
    rescheduleId?: string
  ) => Promise<Appointment>;
  onViewAppointments: () => void;
}

interface DayOption {
  dateISO: string;
  weekdayShort: string;
  dayNum: string;
  monthShort: string;
  dayOfWeek: number;
}

function getUpcomingDays(count = 10): DayOption[] {
  const result: DayOption[] = [];
  const today = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    result.push({
      dateISO: `${yyyy}-${mm}-${dd}`,
      weekdayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(d.getDate()),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
      dayOfWeek: d.getDay(),
    });
  }
  return result;
}

export function BookingModal({
  isOpen,
  onClose,
  initialDepartmentId,
  initialDoctor,
  reschedulingAppointment,
  existingAppointments,
  userProfile,
  isAdminMode = false,
  onConfirmBooking,
  onViewAppointments,
}: BookingModalProps) {
  const upcomingDays = useMemo(() => getUpcomingDays(10), []);

  const [departmentId, setDepartmentId] = useState<DepartmentId>('cardiology');
  const [doctorId, setDoctorId] = useState<string>(DOCTORS[0].id);
  const [dateISO, setDateISO] = useState<string>('');
  const [timeSlot, setTimeSlot] = useState<string>('');
  const [visitType, setVisitType] = useState<VisitType>('In-Person');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmedAppt(null);
    setErrors({});
    setSubmitError('');
    setSubmitting(false);

    let targetDept: DepartmentId = initialDepartmentId ?? 'cardiology';
    let targetDocId = DOCTORS.find((d) => d.departmentId === targetDept)?.id ?? DOCTORS[0].id;

    if (reschedulingAppointment) {
      targetDept = reschedulingAppointment.departmentId;
      targetDocId = reschedulingAppointment.doctorId;
      setVisitType(reschedulingAppointment.visitType);
      setPatientName(reschedulingAppointment.patientName);
      setPatientPhone(reschedulingAppointment.patientPhone);
      setPatientEmail(reschedulingAppointment.patientEmail);
      setReason(reschedulingAppointment.reason);
    } else {
      if (initialDoctor) {
        targetDept = initialDoctor.departmentId;
        targetDocId = initialDoctor.id;
      }
      setVisitType('In-Person');
      setPatientName(isAdminMode ? '' : userProfile?.fullName ?? '');
      setPatientPhone(
        isAdminMode
          ? ''
          : userProfile?.phone && userProfile.phone !== '(000) 000-0000'
          ? userProfile.phone
          : ''
      );
      setPatientEmail(isAdminMode ? '' : userProfile?.email ?? '');
      setReason('');
    }

    setDepartmentId(targetDept);
    setDoctorId(targetDocId);

    const doc = DOCTORS.find((d) => d.id === targetDocId);
    const firstAvailableDay =
      upcomingDays.find((day) => doc?.availableDays.includes(day.dayOfWeek)) ?? upcomingDays[0];
    setDateISO(firstAvailableDay.dateISO);
    setTimeSlot('');
  }, [
    isOpen,
    initialDepartmentId,
    initialDoctor,
    reschedulingAppointment,
    userProfile,
    isAdminMode,
    upcomingDays,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const departmentDoctors = useMemo(
    () => DOCTORS.filter((d) => d.departmentId === departmentId),
    [departmentId]
  );

  const selectedDoctor = useMemo(
    () => DOCTORS.find((d) => d.id === doctorId) ?? departmentDoctors[0],
    [doctorId, departmentDoctors]
  );

  const handleDepartmentChange = (newDeptId: DepartmentId) => {
    setDepartmentId(newDeptId);
    const firstDoc = DOCTORS.find((d) => d.departmentId === newDeptId);
    if (firstDoc) {
      setDoctorId(firstDoc.id);
      const validDay = upcomingDays.find((day) =>
        firstDoc.availableDays.includes(day.dayOfWeek)
      );
      if (validDay) setDateISO(validDay.dateISO);
      setTimeSlot('');
    }
  };

  const handleDoctorChange = (newDoctorId: string) => {
    setDoctorId(newDoctorId);
    const doc = DOCTORS.find((d) => d.id === newDoctorId);
    if (doc) {
      const currentDayObj = upcomingDays.find((d) => d.dateISO === dateISO);
      if (!currentDayObj || !doc.availableDays.includes(currentDayObj.dayOfWeek)) {
        const validDay = upcomingDays.find((day) => doc.availableDays.includes(day.dayOfWeek));
        if (validDay) setDateISO(validDay.dateISO);
      }
      setTimeSlot('');
    }
  };

  const isSlotBooked = (slot: string) => {
    return existingAppointments.some(
      (a) =>
        a.status === 'Confirmed' &&
        a.id !== reschedulingAppointment?.id &&
        a.doctorId === selectedDoctor.id &&
        a.dateISO === dateISO &&
        a.timeSlot === slot
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    setSubmitError('');

    const cleanName = patientName.trim();
    const cleanPhone = patientPhone.trim();
    const cleanEmail = patientEmail.trim();
    const cleanReason = reason.trim();

    if (!dateISO) nextErrors.dateISO = 'Please select an appointment date.';
    if (!timeSlot) nextErrors.timeSlot = 'Please choose an available time slot.';
    if (cleanName.length < 2 || cleanName.length > 100) {
      nextErrors.patientName = 'Enter a patient full name (2–100 characters).';
    }
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (digitsOnly.length < 7 || cleanPhone.length > 30) {
      nextErrors.patientPhone = 'Enter a valid contact phone number.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(cleanEmail) || cleanEmail.length > 160) {
      nextErrors.patientEmail = 'Enter a valid email address for confirmation.';
    }
    if (cleanReason.length > 300) {
      nextErrors.reason = 'Reason must be 300 characters or fewer.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await onConfirmBooking(
        {
          departmentId,
          doctorId: selectedDoctor.id,
          dateISO,
          timeSlot,
          visitType,
          patientName: cleanName,
          patientPhone: cleanPhone,
          patientEmail: cleanEmail,
          reason: cleanReason,
        },
        reschedulingAppointment?.id
      );
      setConfirmedAppt(created);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save appointment.';
      setSubmitError(
        msg.toLowerCase().includes('quota')
          ? 'Database daily quota reached. Please try again tomorrow.'
          : 'Could not save your appointment to Firebase. Please verify your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const selectedDept = DEPARTMENTS.find((d) => d.id === departmentId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div>
            <h2 id="booking-modal-title" className="font-display text-lg font-bold text-slate-900">
              {confirmedAppt
                ? 'Appointment Confirmed'
                : reschedulingAppointment
                ? isAdminMode
                  ? 'Edit / Reschedule Booking'
                  : 'Reschedule Appointment'
                : isAdminMode
                ? 'Add New Patient Booking'
                : 'Book an Appointment'}
            </h2>
            {!confirmedAppt && (
              <p className="text-xs text-slate-500">
                WeCare Hospital · Saved to your patient account
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            aria-label="Close booking dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmation Receipt Screen */}
        {confirmedAppt ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4 pb-6 border-b border-slate-200">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-mono font-medium text-teal-800 tabular-nums">
                  Confirmation Reference #{confirmedAppt.referenceCode}
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Your visit is scheduled
                </h3>
                <p className="text-sm text-slate-600">
                  Saved to your WeCare account for {confirmedAppt.patientName} (
                  {confirmedAppt.patientEmail}).
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Department</div>
                <div className="font-semibold text-slate-900">{selectedDept?.name}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Physician</div>
                <div className="font-semibold text-slate-900">{selectedDoctor.name}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Date & Time</div>
                <div className="font-semibold text-slate-900 tabular-nums">
                  {confirmedAppt.dateISO} at {confirmedAppt.timeSlot}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Visit Format</div>
                <div className="font-semibold text-slate-900">
                  {confirmedAppt.visitType === 'Video Consultation'
                    ? 'Video Consultation (Link sent 30m prior)'
                    : `In-Person · ${selectedDoctor.clinicRoom}`}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-500 leading-relaxed">
              Please arrive 15 minutes before an in-person consultation with photo ID and any
              recent imaging or medication lists.
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewAppointments();
                }}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                View My Appointments
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 space-y-8">
            {submitError && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {/* 1. Department Selection */}
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-900">
                1. Clinical Department
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {DEPARTMENTS.map((dept) => {
                  const active = dept.id === departmentId;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => handleDepartmentChange(dept.id)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-teal-50 border-teal-700 text-teal-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">{dept.name}</div>
                      <div className="text-xs text-slate-500 font-normal truncate">
                        {dept.wing}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Doctor Selection */}
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-900">
                2. Select Specialist in {selectedDept?.name}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {departmentDoctors.map((doc) => {
                  const active = doc.id === selectedDoctor.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleDoctorChange(doc.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                        active
                          ? 'bg-teal-50/70 border-teal-700'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <DoctorAvatar doctor={doc} variant="compact" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {doc.name}
                          </div>
                          <div className="text-xs text-teal-800 font-medium truncate">
                            {doc.role}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                        <span className="truncate">{doc.subspecialty.split('&')[0]}</span>
                        <span className="font-semibold text-slate-900 tabular-nums shrink-0 ml-2">
                          ${doc.consultationFee}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Date & Time Slot */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="block text-sm font-semibold text-slate-900">
                  3. Choose Date & Time
                </label>
                <span className="text-xs text-slate-500">
                  {selectedDoctor.name} · {selectedDoctor.clinicRoom}
                </span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {upcomingDays.map((day) => {
                  const isClinicDay = selectedDoctor.availableDays.includes(day.dayOfWeek);
                  const active = dateISO === day.dateISO;
                  return (
                    <button
                      key={day.dateISO}
                      type="button"
                      disabled={!isClinicDay}
                      onClick={() => {
                        setDateISO(day.dateISO);
                        setTimeSlot('');
                        setErrors((prev) => ({ ...prev, dateISO: '' }));
                      }}
                      className={`py-2 px-1 rounded-lg border text-center transition-colors ${
                        !isClinicDay
                          ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
                          : active
                          ? 'bg-teal-700 border-teal-700 text-white cursor-pointer'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 cursor-pointer'
                      }`}
                    >
                      <div className="text-[11px] uppercase">{day.weekdayShort}</div>
                      <div className="text-sm font-bold tabular-nums">{day.dayNum}</div>
                      <div className="text-[10px] opacity-80">{day.monthShort}</div>
                    </button>
                  );
                })}
              </div>
              {errors.dateISO && (
                <p className="text-xs text-rose-700 font-medium">{errors.dateISO}</p>
              )}

              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Morning Session</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {TIME_SLOTS.morning.map((slot) => {
                        const booked = isSlotBooked(slot);
                        const active = timeSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={booked}
                            onClick={() => {
                              setTimeSlot(slot);
                              setErrors((prev) => ({ ...prev, timeSlot: '' }));
                            }}
                            className={`py-2 px-3 rounded-lg border text-xs font-mono tabular-nums transition-colors ${
                              booked
                                ? 'bg-slate-50 border-slate-100 text-slate-300 line-through cursor-not-allowed'
                                : active
                                ? 'bg-teal-700 border-teal-700 text-white font-semibold cursor-pointer'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 cursor-pointer'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Afternoon Session</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {TIME_SLOTS.afternoon.map((slot) => {
                        const booked = isSlotBooked(slot);
                        const active = timeSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={booked}
                            onClick={() => {
                              setTimeSlot(slot);
                              setErrors((prev) => ({ ...prev, timeSlot: '' }));
                            }}
                            className={`py-2 px-3 rounded-lg border text-xs font-mono tabular-nums transition-colors ${
                              booked
                                ? 'bg-slate-50 border-slate-100 text-slate-300 line-through cursor-not-allowed'
                                : active
                                ? 'bg-teal-700 border-teal-700 text-white font-semibold cursor-pointer'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 cursor-pointer'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                {errors.timeSlot && (
                  <p className="text-xs text-rose-700 font-medium">{errors.timeSlot}</p>
                )}
              </div>
            </div>

            {/* 4. Visit Type & Patient Details */}
            <div className="space-y-4 pt-2 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="text-sm font-semibold text-slate-900">
                  4. Patient Information
                </label>

                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start">
                  {(['In-Person', 'Video Consultation'] as VisitType[]).map((type) => {
                    const active = visitType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setVisitType(type)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {type === 'In-Person' ? (
                          <MapPin className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                        ) : (
                          <Video className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                        )}
                        <span>{type}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="patient-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Patient Full Name *
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    maxLength={100}
                    value={patientName}
                    onChange={(e) => {
                      setPatientName(e.target.value);
                      setErrors((prev) => ({ ...prev, patientName: '' }));
                    }}
                    placeholder="e.g., Jordan Taylor"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                  />
                  {errors.patientName && (
                    <p className="text-xs text-rose-700 mt-1">{errors.patientName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="patient-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    id="patient-phone"
                    type="tel"
                    maxLength={30}
                    value={patientPhone}
                    onChange={(e) => {
                      setPatientPhone(e.target.value);
                      setErrors((prev) => ({ ...prev, patientPhone: '' }));
                    }}
                    placeholder="(555) 390-1420"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                  />
                  {errors.patientPhone && (
                    <p className="text-xs text-rose-700 mt-1">{errors.patientPhone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="patient-email" className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    id="patient-email"
                    type="email"
                    maxLength={160}
                    value={patientEmail}
                    onChange={(e) => {
                      setPatientEmail(e.target.value);
                      setErrors((prev) => ({ ...prev, patientEmail: '' }));
                    }}
                    placeholder="patient@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                  />
                  {errors.patientEmail && (
                    <p className="text-xs text-rose-700 mt-1">{errors.patientEmail}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="visit-reason" className="block text-xs font-medium text-slate-700 mb-1">
                    Reason for Visit (Optional)
                  </label>
                  <input
                    id="visit-reason"
                    type="text"
                    maxLength={300}
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      setErrors((prev) => ({ ...prev, reason: '' }));
                    }}
                    placeholder="Annual checkup, follow-up..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                  />
                  {errors.reason && (
                    <p className="text-xs text-rose-700 mt-1">{errors.reason}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Submit */}
            <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-500">
                Consultation Fee:{' '}
                <span className="font-semibold text-slate-900 tabular-nums">
                  ${selectedDoctor.consultationFee}
                </span>{' '}
                · Paid at check-in or via insurance
              </div>

              <div className="flex items-center gap-3 justify-end">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Saving...'
                      : reschedulingAppointment
                      ? 'Save New Time'
                      : 'Confirm Appointment'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
