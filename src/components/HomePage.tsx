import { ArrowRight, Calendar, Clock, PhoneCall } from 'lucide-react';
import {
  DEPARTMENTS,
  DOCTORS,
  HOSPITAL_IMAGES,
  HOSPITAL_METRICS,
  TESTIMONIALS,
} from '../data/hospitalData';
import { DepartmentId, Doctor, PageRoute } from '../types/hospital';
import { SafeImage } from './SafeImage';
import { DoctorAvatar } from './DoctorAvatar';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onSelectDepartment: (departmentId: DepartmentId) => void;
  onBookWithDoctor: (doctor: Doctor) => void;
  onViewDoctorProfile: (doctor: Doctor) => void;
  onOpenBooking: (departmentId?: DepartmentId) => void;
}

export function HomePage({
  onNavigate,
  onSelectDepartment,
  onBookWithDoctor,
  onViewDoctorProfile,
  onOpenBooking,
}: HomePageProps) {
  const featuredDoctors = DOCTORS.filter((d) => Boolean(d.imageUrl));

  return (
    <div>
      {/* Hero Section: Asymmetric 2-column split with dominant architectural photography */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-sm font-medium text-teal-800">
                WeCare Medical Campus · Accredited Multi-Specialty Center
              </div>

              <h1
                className="font-display font-bold tracking-tight text-slate-900 text-balance leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Coordinated clinical care built around your recovery.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                At WeCare Hospital, eighteen board-certified physicians across six specialized
                departments collaborate under one roof—offering same-week consultations, precision
                diagnostics, and online appointment scheduling.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenBooking()}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <span>Book Appointment</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('departments')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 bg-white rounded-lg transition-colors duration-150 whitespace-nowrap cursor-pointer"
                >
                  <span>Explore Departments</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  <span className="tabular-nums">24/7 Emergency: (555) 234-8900</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  <span>Outpatient Clinics: Mon–Sat</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] lg:min-h-[440px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={HOSPITAL_IMAGES.heroAtrium}
                  alt="Sunlight-filled main atrium of WeCare Hospital with limestone walls, timber accents, and reception desk"
                  className="w-full h-full object-cover"
                  fallbackTitle="WeCare Hospital Main Atrium"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Clinical Proof Strip below Hero Split */}
          <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {HOSPITAL_METRICS.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-slate-900">{metric.label}</div>
                <div className="text-xs text-slate-500">{metric.context}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clinical Departments Overview */}
      <section className="py-16 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-medium text-teal-800">Specialized Care Units</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Six clinical departments staffed by dedicated physician teams.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-900 whitespace-nowrap self-start md:self-auto cursor-pointer"
            >
              <span>View all departments</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {DEPARTMENTS.map((dept, index) => {
              const deptDoctors = DOCTORS.filter((doc) => doc.departmentId === dept.id);
              const isLeadCard = index === 0;

              return (
                <div
                  key={dept.id}
                  className={`bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-colors duration-150 hover:border-slate-300 ${
                    isLeadCard ? 'md:col-span-2 lg:col-span-1' : ''
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono tabular-nums font-medium text-teal-800">
                        {dept.code}. {dept.shortTitle}
                      </span>
                      <span className="tabular-nums">{deptDoctors.length} Doctors</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {dept.name}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{dept.summary}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-xs font-medium text-slate-500">Department Physicians</div>
                      <ul className="space-y-1 text-sm text-slate-700">
                        {deptDoctors.map((doc) => (
                          <li key={doc.id} className="flex items-center justify-between gap-2">
                            <span className="truncate">{doc.name}</span>
                            <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                              {doc.credentials}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectDepartment(dept.id)}
                      className="text-sm font-medium text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                    >
                      Explore unit
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBooking(dept.id)}
                      className="text-sm font-semibold text-teal-800 hover:text-teal-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <span>Book visit</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Medical Leadership */}
      <section className="py-16 lg:py-24 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-medium text-teal-800">Medical Staff</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Experienced specialists focused on clear communication.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-900 whitespace-nowrap self-start md:self-auto cursor-pointer"
            >
              <span>Browse all 18 doctors</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredDoctors.map((doctor) => {
              const dept = DEPARTMENTS.find((d) => d.id === doctor.departmentId);
              return (
                <article
                  key={doctor.id}
                  className="bg-slate-50/70 border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <DoctorAvatar doctor={doctor} variant="portrait" />
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-slate-500">
                        <span>{dept?.name}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{doctor.experienceYears} yrs experience</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {doctor.name}
                      </h3>
                      <p className="text-sm font-medium text-teal-800">{doctor.role}</p>
                      <p className="text-sm text-slate-600 leading-relaxed pt-1">{doctor.bio}</p>
                    </div>
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-200 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onViewDoctorProfile(doctor)}
                      className="text-sm font-medium text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                    >
                      View profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookWithDoctor(doctor)}
                      className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Book Appointment
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Patient Outcomes & Clinical Environment */}
      <section className="py-16 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch mb-16">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
              <p className="text-sm font-medium text-teal-800">Why Patients Choose WeCare</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Modern diagnostics paired with unhurried consultation time.
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Every new patient appointment includes a minimum 30-minute consultation window,
                direct digital access to lab and imaging results, and coordinated referrals across
                departments whenever complex care is needed.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
                >
                  <span>Read about our clinical standards</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-white">
                <SafeImage
                  src={HOSPITAL_IMAGES.clinicalSuite}
                  alt="Physician consulting with a patient inside a sunlit diagnostic room at WeCare Hospital"
                  className="w-full h-full object-cover"
                  fallbackTitle="WeCare Clinical Consultation Suite"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="text-xs font-medium text-teal-800">{item.outcome}</div>
                  <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
                </div>
                <footer className="pt-4 border-t border-slate-100">
                  <div className="text-sm font-semibold text-slate-900">{item.patientName}</div>
                  <div className="text-xs text-slate-500">{item.departmentName}</div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
