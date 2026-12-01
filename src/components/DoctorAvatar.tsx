import { Doctor } from '../types/hospital';
import { SafeImage } from './SafeImage';
import { DEPARTMENTS } from '../data/hospitalData';

interface DoctorAvatarProps {
  doctor: Doctor;
  variant?: 'card' | 'compact' | 'portrait';
}

const TONE_MAP: Record<Doctor['accentTone'], { bg: string; ink: string; line: string }> = {
  teal: {
    bg: 'bg-gradient-to-br from-teal-900 via-teal-800 to-slate-900',
    ink: 'text-teal-50',
    line: 'text-teal-200/80',
  },
  slate: {
    bg: 'bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950',
    ink: 'text-slate-50',
    line: 'text-slate-300/80',
  },
  sky: {
    bg: 'bg-gradient-to-br from-sky-900 via-slate-800 to-slate-900',
    ink: 'text-sky-50',
    line: 'text-sky-200/80',
  },
  indigo: {
    bg: 'bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900',
    ink: 'text-slate-50',
    line: 'text-indigo-200/80',
  },
};

export function DoctorAvatar({ doctor, variant = 'card' }: DoctorAvatarProps) {
  const dept = DEPARTMENTS.find((d) => d.id === doctor.departmentId);
  const tone = TONE_MAP[doctor.accentTone];

  if (variant === 'compact') {
    if (doctor.imageUrl) {
      return (
        <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-slate-200">
          <SafeImage
            src={doctor.imageUrl}
            alt={`${doctor.name}, ${doctor.role}`}
            className="w-full h-full object-cover object-top"
            fallbackTitle={doctor.initials}
          />
        </div>
      );
    }
    return (
      <div
        className={`w-12 h-12 rounded-lg shrink-0 flex items-center justify-center font-display font-semibold text-sm tracking-tight ${tone.bg} ${tone.ink}`}
        aria-hidden="true"
      >
        {doctor.initials}
      </div>
    );
  }

  const aspectClass = variant === 'portrait' ? 'aspect-[3/4]' : 'aspect-[4/3]';

  if (doctor.imageUrl) {
    return (
      <div className={`${aspectClass} w-full overflow-hidden rounded-lg bg-slate-100 border border-slate-200`}>
        <SafeImage
          src={doctor.imageUrl}
          alt={`${doctor.name}, ${doctor.role}`}
          className="w-full h-full object-cover object-top"
          fallbackTitle={doctor.name}
        />
      </div>
    );
  }

  return (
    <div
      className={`${aspectClass} w-full rounded-lg ${tone.bg} p-5 flex flex-col justify-between relative overflow-hidden border border-slate-800/10`}
      aria-label={`${doctor.name} clinical profile monogram`}
    >
      <div className="flex items-center justify-between text-xs">
        <span className={`font-medium ${tone.line}`}>{dept?.name}</span>
        <span className={`font-mono tabular-nums ${tone.line}`}>MD</span>
      </div>
      <div className="my-auto flex flex-col items-center justify-center py-2">
        <div className="w-16 h-16 rounded-full border border-white/20 bg-white/10 flex items-center justify-center">
          <span className={`font-display text-xl font-semibold tracking-tight ${tone.ink}`}>
            {doctor.initials}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs border-t border-white/15 pt-3">
        <span className={tone.line}>{doctor.clinicRoom.split(',')[0]}</span>
        <span className={`tabular-nums ${tone.line}`}>{doctor.experienceYears} yrs</span>
      </div>
    </div>
  );
}
