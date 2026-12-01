import { ArrowRight, CheckCircle2, Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { HOSPITAL_IMAGES, HOSPITAL_METRICS } from '../data/hospitalData';
import { PageRoute } from '../types/hospital';
import { SafeImage } from './SafeImage';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenBooking: () => void;
}

const CARE_PILLARS = [
  {
    number: '01',
    title: 'Integrated Multi-Specialty Consultations',
    description:
      'Complex diagnoses rarely fit inside a single specialty. Our shared electronic health chart allows cardiologists, neurologists, oncologists, and surgeons to review imaging together and deliver unified treatment recommendations.',
  },
  {
    number: '02',
    title: 'Same-Week Diagnostic Clarity',
    description:
      'On-site 3-Tesla MRI, 640-slice cardiac CT, and automated clinical pathology labs operate seven days a week, eliminating multi-week wait times between your initial doctor visit and diagnostic results.',
  },
  {
    number: '03',
    title: 'Transparent Care & Scheduling',
    description:
      'Patients see clear consultation fees, clinic wing locations, and real-time physician availability upfront. Appointment changes or cancellations can be handled online without phone hold queues.',
  },
  {
    number: '04',
    title: 'Hospital-Wide Safety & Hygiene Governance',
    description:
      'Joint Commission accredited protocols, HEPA-filtered surgical suites, and dedicated infection-control nursing rounds maintain strict clinical safety across every inpatient and outpatient wing.',
  },
];

export function AboutPage({ onNavigate, onOpenBooking }: AboutPageProps) {
  return (
    <div className="bg-slate-50">
      {/* Header & Campus Story */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-sm font-medium text-teal-800">About WeCare Hospital</p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 text-balance leading-[1.12]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
              >
                Built to make specialized hospital care calm, fast, and personal.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                Founded in 2008 as a community cardiac and diagnostic clinic, WeCare Hospital has
                grown into a 280-bed multi-specialty medical campus serving families across the
                region. Every architectural detail—from sunlit courtyard waiting areas to
                acoustic-insulated inpatient rooms—was designed to reduce clinical anxiety and
                support faster recovery.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Schedule a Consultation
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('doctors')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap cursor-pointer"
                >
                  <span>Meet our physicians</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={HOSPITAL_IMAGES.aboutCampus}
                  alt="Exterior courtyard and main glass entrance of WeCare Hospital surrounded by landscaped trees"
                  className="w-full h-full object-cover"
                  fallbackTitle="WeCare Hospital Campus Exterior"
                />
              </div>
            </div>
          </div>

          <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {HOSPITAL_METRICS.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-slate-900">{metric.label}</div>
                <div className="text-xs text-slate-500">{metric.context}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clinical Standards & Principles */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-sm font-medium text-teal-800">How We Practice Medicine</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Four clinical standards guiding every patient visit.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CARE_PILLARS.map((pillar) => (
              <div
                key={pillar.number}
                className="bg-white border border-slate-200 rounded-xl p-7 space-y-3"
              >
                <div className="font-mono text-sm font-medium text-teal-800 tabular-nums">
                  {pillar.number}.
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">{pillar.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Accreditation & Campus Information */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Accreditations & Patient Amenities
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                WeCare Hospital undergoes independent clinical quality audits each year to uphold
                national benchmarks for surgical safety, medication accuracy, and emergency response.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {[
                  'Joint Commission Hospital Accreditation',
                  'Primary Stroke Center Certification',
                  'Accredited Chest Pain & Cardiac Center',
                  'On-Site 24-Hour Outpatient Pharmacy',
                  'Valet & Accessible Ground Parking',
                  'Multilingual Patient Navigation Desk',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2
                      className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
                <span>Campus Directory & Visiting Hours</span>
              </div>

              <div className="space-y-4 text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-medium text-slate-900">Main Medical Campus</div>
                    <div>420 Meridian Medical Parkway, Suite 100</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-medium text-slate-900">Visiting & Clinic Hours</div>
                    <div>Inpatient Visiting: Daily, 8:00 AM – 8:30 PM</div>
                    <div>Outpatient Clinics: Mon–Sat, 7:30 AM – 7:00 PM</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-medium text-slate-900">Direct Contact Lines</div>
                    <div className="tabular-nums">24/7 Emergency Triage: (555) 234-8900</div>
                    <div className="tabular-nums">Central Appointments: (555) 234-8910</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
