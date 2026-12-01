import { ArrowRight, Building2, Calendar, Clock, Phone } from 'lucide-react';
import { DEPARTMENTS, DOCTORS } from '../data/hospitalData';
import { DepartmentId, Doctor } from '../types/hospital';
import { DoctorAvatar } from './DoctorAvatar';

interface DepartmentsPageProps {
  selectedDepartmentId: DepartmentId;
  onSelectDepartment: (id: DepartmentId) => void;
  onBookWithDoctor: (doctor: Doctor) => void;
  onOpenBooking: (departmentId: DepartmentId) => void;
  onViewDoctorProfile: (doctor: Doctor) => void;
}

export function DepartmentsPage({
  selectedDepartmentId,
  onSelectDepartment,
  onBookWithDoctor,
  onOpenBooking,
  onViewDoctorProfile,
}: DepartmentsPageProps) {
  const activeDept =
    DEPARTMENTS.find((d) => d.id === selectedDepartmentId) ?? DEPARTMENTS[0];
  const deptDoctors = DOCTORS.filter((doc) => doc.departmentId === activeDept.id);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      {/* Page Header */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-3xl space-y-3">
            <p className="text-sm font-medium text-teal-800">Clinical Departments</p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 text-balance"
              style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)' }}
            >
              Six specialized departments with dedicated physician teams.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Select any department below to review diagnostic capabilities, procedures, clinic
              location, and the specialists practicing within that unit.
            </p>
          </div>

          {/* Interactive Department Segmented Selector */}
          <div
            className="mt-8 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Hospital Departments"
          >
            {DEPARTMENTS.map((dept) => {
              const isActive = dept.id === activeDept.id;
              const count = DOCTORS.filter((d) => d.departmentId === dept.id).length;
              return (
                <button
                  key={dept.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectDepartment(dept.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>{dept.name}</span>
                  <span
                    className={`ml-2 text-xs tabular-nums ${
                      isActive ? 'text-teal-100' : 'text-slate-400'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Department Details + Assigned Doctors */}
      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Department Clinical Overview */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="font-mono text-teal-800 tabular-nums">
                    Department {activeDept.code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeDept.shortTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{deptDoctors.length} Specialists</span>
                </div>

                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                  {activeDept.name}
                </h2>

                <p className="text-base text-slate-600 leading-relaxed">{activeDept.description}</p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenBooking(activeDept.id)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                    <span>Book in {activeDept.name}</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6 lg:border-l lg:border-slate-100 lg:pl-8">
                <div className="space-y-3 text-sm text-slate-600">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>
                      {activeDept.wing} · {activeDept.floor}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>{activeDept.hours}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">Direct Desk: (555) 234-8900 {activeDept.phoneExt}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">Core Procedures</h3>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {activeDept.procedures.map((proc) => (
                      <li key={proc} className="flex items-start gap-2">
                        <span className="text-teal-700 font-bold" aria-hidden="true">
                          ·
                        </span>
                        <span>{proc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">Diagnostic Technology</h3>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {activeDept.equipment.map((eq) => (
                      <li key={eq} className="flex items-start gap-2">
                        <span className="text-teal-700 font-bold" aria-hidden="true">
                          ·
                        </span>
                        <span>{eq}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Doctors in this Department */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {activeDept.name} Physicians ({deptDoctors.length})
                </h3>
                <p className="text-sm text-slate-600">
                  Choose a specialist below to review credentials or schedule an appointment directly.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {deptDoctors.map((doctor) => (
                <article
                  key={doctor.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <DoctorAvatar doctor={doctor} variant="card" />

                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500">
                        <span>{doctor.credentials}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{doctor.experienceYears} yrs exp</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">${doctor.consultationFee} visit</span>
                      </div>

                      <h4 className="font-display text-lg font-bold text-slate-900">
                        {doctor.name}
                      </h4>
                      <p className="text-sm font-medium text-teal-800">{doctor.role}</p>
                      <p className="text-xs text-slate-500">{doctor.subspecialty}</p>
                      <p className="text-sm text-slate-600 leading-relaxed pt-1">{doctor.bio}</p>
                    </div>
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onViewDoctorProfile(doctor)}
                      className="text-sm font-medium text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                    >
                      Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookWithDoctor(doctor)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Book Doctor</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Quick Directory of All 6 Departments */}
          <div className="pt-6 border-t border-slate-200">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
              All Clinical Departments at a Glance
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {DEPARTMENTS.map((dept) => {
                const isSelected = dept.id === activeDept.id;
                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => {
                      onSelectDepartment(dept.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50/70 border-teal-700/40'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span className="font-mono tabular-nums text-teal-800">{dept.code}</span>
                      <span>{dept.wing}</span>
                    </div>
                    <div className="font-display font-bold text-slate-900">{dept.name}</div>
                    <div className="text-xs text-slate-600 mt-1">{dept.shortTitle}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
