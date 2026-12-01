import { DEPARTMENTS } from '../data/hospitalData';
import { DepartmentId, PageRoute } from '../types/hospital';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onSelectDepartment: (departmentId: DepartmentId) => void;
  onOpenBooking: () => void;
}

export function Footer({ onNavigate, onSelectDepartment, onOpenBooking }: FooterProps) {
  const go = (page: PageRoute) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          <div className="md:col-span-4 space-y-4">
            <div className="font-display text-xl font-bold tracking-tight text-white">
              WeCare Hospital
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Multi-specialty academic medical center delivering evidence-based clinical care,
              diagnostic precision, and coordinated specialist consultations.
            </p>
            <div className="pt-2 space-y-1 text-sm text-slate-400">
              <p>420 Meridian Medical Parkway, Suite 100</p>
              <p className="tabular-nums">Emergency Desk: (555) 234-8900 · 24/7</p>
              <p className="tabular-nums">Appointments: (555) 234-8910</p>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Hospital</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => go('home')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('about')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  About WeCare
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('departments')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Departments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('doctors')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Find a Doctor
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('appointments')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  My Appointments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('login')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Patient Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Admin Portal
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Clinical Departments</h3>
            <ul className="space-y-2.5 text-sm">
              {DEPARTMENTS.map((dept) => (
                <li key={dept.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDepartment(dept.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {dept.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-4">
            <h3 className="text-sm font-semibold text-white">Patient Hours & Scheduling</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p>Outpatient Clinics: Mon–Sat, 7:30 AM – 7:00 PM</p>
              <p>Diagnostic Imaging: Mon–Sat, 7:00 AM – 8:00 PM</p>
              <p>Emergency & Trauma: Open 24 Hours Daily</p>
            </div>
            <button
              type="button"
              onClick={onOpenBooking}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Book Appointment
            </button>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} WeCare Hospital. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Joint Commission Accredited</span>
            <span aria-hidden="true">·</span>
            <span>HIPAA Notice of Privacy Practices</span>
            <span aria-hidden="true">·</span>
            <span>Patient Rights</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
