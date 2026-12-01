import { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { DEPARTMENTS, DOCTORS } from '../data/hospitalData';
import { DepartmentId, Doctor } from '../types/hospital';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorsPageProps {
  onBookWithDoctor: (doctor: Doctor) => void;
  onViewDoctorProfile: (doctor: Doctor) => void;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function DoctorsPage({ onBookWithDoctor, onViewDoctorProfile }: DoctorsPageProps) {
  const [selectedDept, setSelectedDept] = useState<'all' | DepartmentId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DOCTORS.filter((doc) => {
      const matchesDept = selectedDept === 'all' || doc.departmentId === selectedDept;
      if (!matchesDept) return false;
      if (!q) return true;
      const deptName = DEPARTMENTS.find((d) => d.id === doc.departmentId)?.name.toLowerCase() ?? '';
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.subspecialty.toLowerCase().includes(q) ||
        doc.role.toLowerCase().includes(q) ||
        deptName.includes(q) ||
        doc.languages.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [selectedDept, searchQuery]);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      {/* Header & Filter Controls */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-teal-800">Medical Staff Directory</p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 text-balance"
                style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)' }}
              >
                Find a physician across our six clinical departments.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                Browse all eighteen board-certified specialists by department, subspecialty, or
                spoken language and schedule an in-person or video consultation.
              </p>
            </div>

            {/* Search Input */}
            <div className="w-full lg:w-80 shrink-0">
              <label htmlFor="doctor-search" className="sr-only">
                Search doctors by name, specialty, or language
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="doctor-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, specialty, language..."
                  className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Department Segmented Filter Bar */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by department">
            <button
              type="button"
              onClick={() => setSelectedDept('all')}
              className={`px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDept === 'all'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Departments ({DOCTORS.length})
            </button>
            {DEPARTMENTS.map((dept) => {
              const active = selectedDept === dept.id;
              const count = DOCTORS.filter((d) => d.departmentId === dept.id).length;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => setSelectedDept(dept.id)}
                  className={`px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {dept.name} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Doctors Grid */}
      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6 text-sm text-slate-600">
            <span className="tabular-nums">
              Showing {filteredDoctors.length} of {DOCTORS.length} physicians
            </span>
            {(selectedDept !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDept('all');
                  setSearchQuery('');
                }}
                className="text-teal-800 font-medium hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <p className="font-display text-lg font-bold text-slate-900">
                No physicians match your current search
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Try clearing your search term or switching back to all clinical departments.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDept('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  Show All Doctors
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDoctors.map((doctor) => {
                const dept = DEPARTMENTS.find((d) => d.id === doctor.departmentId);
                const daysText = doctor.availableDays.map((d) => DAY_LABELS[d]).join(', ');

                return (
                  <article
                    key={doctor.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between transition-colors duration-150 hover:border-slate-300"
                  >
                    <div className="space-y-4">
                      <DoctorAvatar doctor={doctor} variant="card" />

                      <div className="space-y-1.5">
                        <div className="text-xs text-slate-500">
                          <span className="font-medium text-teal-800">{dept?.name}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{doctor.credentials}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{doctor.experienceYears} yrs</span>
                        </div>

                        <h2 className="font-display text-xl font-bold text-slate-900">
                          {doctor.name}
                        </h2>
                        <p className="text-sm font-medium text-slate-700">{doctor.role}</p>
                        <p className="text-xs text-slate-500">{doctor.subspecialty}</p>

                        <div className="pt-3 mt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-400">Clinic Days</span>
                            <span className="font-medium text-slate-700 text-right">{daysText}</span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-400">Languages</span>
                            <span className="font-medium text-slate-700 text-right">
                              {doctor.languages.join(', ')}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-400">Consultation</span>
                            <span className="font-medium text-slate-900 tabular-nums">
                              ${doctor.consultationFee}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onViewDoctorProfile(doctor)}
                        className="text-sm font-medium text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        Full Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookWithDoctor(doctor)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>Book Visit</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
