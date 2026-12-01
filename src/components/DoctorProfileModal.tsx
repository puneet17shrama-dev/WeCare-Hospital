import { useEffect } from 'react';
import { Award, Building2, Calendar, Clock, GraduationCap, Languages, X } from 'lucide-react';
import { DEPARTMENTS } from '../data/hospitalData';
import { Doctor } from '../types/hospital';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorProfileModalProps {
  doctor: Doctor | null;
  onClose: () => void;
  onBookWithDoctor: (doctor: Doctor) => void;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function DoctorProfileModal({
  doctor,
  onClose,
  onBookWithDoctor,
}: DoctorProfileModalProps) {
  useEffect(() => {
    if (!doctor) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [doctor, onClose]);

  if (!doctor) return null;

  const dept = DEPARTMENTS.find((d) => d.id === doctor.departmentId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doctor-profile-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div className="text-xs font-medium text-teal-800">
            {dept?.name} · Physician Profile
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Close profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
            <div className="sm:col-span-5">
              <DoctorAvatar doctor={doctor} variant="portrait" />
            </div>

            <div className="sm:col-span-7 space-y-3">
              <div className="text-xs text-slate-500">
                <span>{doctor.credentials}</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{doctor.experienceYears} years experience</span>
              </div>

              <h2 id="doctor-profile-title" className="font-display text-2xl font-bold text-slate-900">
                {doctor.name}
              </h2>

              <p className="text-sm font-semibold text-teal-800">{doctor.role}</p>
              <p className="text-sm text-slate-600">{doctor.subspecialty}</p>
              <p className="text-sm text-slate-700 leading-relaxed pt-2">{doctor.bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-sm">
            <div className="flex items-start gap-3">
              <GraduationCap className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-medium text-slate-500">Medical Education</div>
                <div className="text-slate-900">{doctor.education}</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Award className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-medium text-slate-500">Board Certification</div>
                <div className="text-slate-900">{doctor.boardCertification}</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Building2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-medium text-slate-500">Clinic Suite</div>
                <div className="text-slate-900">{doctor.clinicRoom}</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Languages className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-medium text-slate-500">Languages Spoken</div>
                <div className="text-slate-900">{doctor.languages.join(', ')}</div>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:col-span-2">
              <Clock className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-medium text-slate-500">Weekly Clinic Schedule</div>
                <div className="text-slate-900">
                  {doctor.availableDays.map((d) => DAY_NAMES[d]).join(' · ')} (Morning & Afternoon
                  Sessions)
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">Standard Consultation Fee</div>
              <div className="font-display text-xl font-bold text-slate-900 tabular-nums">
                ${doctor.consultationFee}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookWithDoctor(doctor);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Book with {doctor.name.replace('Dr. ', 'Dr. ')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
