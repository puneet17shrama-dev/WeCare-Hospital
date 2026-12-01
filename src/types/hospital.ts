export type PageRoute = 'home' | 'about' | 'departments' | 'doctors' | 'appointments' | 'login' | 'admin';

export type DepartmentId =
  | 'cardiology'
  | 'neurology'
  | 'orthopedics'
  | 'pediatrics'
  | 'dermatology'
  | 'oncology';

export interface Department {
  id: DepartmentId;
  code: string;
  name: string;
  shortTitle: string;
  summary: string;
  description: string;
  wing: string;
  floor: string;
  phoneExt: string;
  hours: string;
  procedures: string[];
  equipment: string[];
}

export interface Doctor {
  id: string;
  name: string;
  credentials: string;
  departmentId: DepartmentId;
  role: string;
  subspecialty: string;
  experienceYears: number;
  languages: string[];
  education: string;
  boardCertification: string;
  clinicRoom: string;
  availableDays: number[]; // 0 = Sun, 1 = Mon ... 6 = Sat
  consultationFee: number;
  bio: string;
  imageUrl?: string;
  initials: string;
  accentTone: 'teal' | 'slate' | 'sky' | 'indigo';
}

export type VisitType = 'In-Person' | 'Video Consultation';

export type AppointmentStatus = 'Confirmed' | 'Cancelled';

export interface UserPrivateProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
}

export interface Appointment {
  id: string;
  userId?: string;
  referenceCode: string;
  departmentId: DepartmentId;
  doctorId: string;
  dateISO: string; // YYYY-MM-DD
  timeSlot: string; // e.g., "09:45 AM"
  visitType: VisitType;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  reason: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface Testimonial {
  id: string;
  patientName: string;
  departmentName: string;
  outcome: string;
  quote: string;
}
