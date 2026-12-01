import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Calendar, CheckCircle2, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { HOSPITAL_IMAGES } from '../data/hospitalData';
import { syncUserProfile } from '../services/hospitalFirestore';
import { PageRoute, UserPrivateProfile } from '../types/hospital';
import { AuthPanel } from './AuthPanel';
import { SafeImage } from './SafeImage';

interface LoginPageProps {
  authReady: boolean;
  currentUser: User | null;
  userProfile: UserPrivateProfile | null;
  onAuthSuccess: (user: User) => void;
  onSignOut: () => Promise<void>;
  onNavigate: (page: PageRoute) => void;
  onOpenBooking: () => void;
  onProfileUpdated: (profile: UserPrivateProfile) => void;
}

export function LoginPage({
  authReady,
  currentUser,
  userProfile,
  onAuthSuccess,
  onSignOut,
  onNavigate,
  onOpenBooking,
  onProfileUpdated,
}: LoginPageProps) {
  const isVerifiedSignedIn = Boolean(currentUser && currentUser.emailVerified);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (userProfile) {
      setEditName(userProfile.fullName);
      setEditPhone(
        userProfile.phone === '(000) 000-0000' ? '' : userProfile.phone
      );
    } else if (currentUser) {
      setEditName(currentUser.displayName || '');
      setEditPhone('');
    }
  }, [userProfile, currentUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSaveMessage('');
    setSaveError('');

    const cleanName = editName.trim();
    const cleanPhone = editPhone.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setSaveError('Please enter your full name (2–100 characters).');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7 || cleanPhone.length > 30) {
      setSaveError('Please enter a valid contact phone number.');
      return;
    }

    setSaving(true);
    try {
      const updated = await syncUserProfile(currentUser, {
        fullName: cleanName,
        phone: cleanPhone,
      });
      onProfileUpdated(updated);
      setSaveMessage('Your contact profile has been saved.');
    } catch {
      setSaveError('Could not save profile changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-12 lg:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Context & Hospital Trust */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <p className="text-sm font-medium text-teal-800">
                WeCare Patient Portal
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 text-balance leading-[1.12]"
                style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)' }}
              >
                {isVerifiedSignedIn
                  ? 'Your patient account & saved contact details.'
                  : 'Sign in or create your WeCare patient account.'}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-lg">
                Your verified account keeps your contact details ready for instant appointment
                booking and lets you view, reschedule, or cancel upcoming consultations anytime.
              </p>

              <ul className="space-y-3 pt-2 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Private patient contact details isolated per verified account</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Direct access to all 18 specialists across 6 clinical departments</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Instant confirmation reference codes with online rescheduling</span>
                </li>
              </ul>
            </div>

            <div className="hidden lg:block h-64 rounded-xl overflow-hidden border border-slate-200 bg-white">
              <SafeImage
                src={HOSPITAL_IMAGES.heroAtrium}
                alt="WeCare Hospital sunlit main reception atrium"
                className="w-full h-full object-cover"
                fallbackTitle="WeCare Hospital Atrium"
              />
            </div>
          </div>

          {/* Right Column: Login / Registration Card or Signed-In Profile Card */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
              {!authReady ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Checking session status...
                </div>
              ) : isVerifiedSignedIn ? (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
                    <div className="flex items-start gap-3.5">
                      <div className="w-11 h-11 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="text-xs font-medium text-emerald-700">
                          Signed In · Verified Account
                        </div>
                        <h2 className="font-display text-xl font-bold text-slate-900">
                          {userProfile?.fullName || currentUser?.displayName || 'WeCare Patient'}
                        </h2>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {userProfile?.email || currentUser?.email}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>

                  {/* Quick Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={onOpenBooking}
                      className="px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                    >
                      Book Appointment
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('appointments')}
                      className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                    >
                      View My Appointments
                    </button>
                  </div>

                  {/* Update Patient Contact Details */}
                  <form onSubmit={handleSaveProfile} noValidate className="pt-4 border-t border-slate-200 space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Patient Contact Details
                    </h3>

                    {saveError && (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                        {saveError}
                      </div>
                    )}
                    {saveMessage && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                        {saveMessage}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                          Full Name
                        </label>
                        <input
                          id="profile-name"
                          type="text"
                          maxLength={100}
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                        />
                      </div>

                      <div>
                        <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-700 mb-1">
                          Phone Number
                        </label>
                        <input
                          id="profile-phone"
                          type="tel"
                          maxLength={30}
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="(555) 390-1420"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {saving ? 'Saving...' : 'Save Contact Details'}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Patient Sign In
                    </h2>
                    <p className="text-sm text-slate-500">
                      Sign in with Google or your WeCare email account.
                    </p>
                  </div>

                  <AuthPanel
                    currentUser={currentUser}
                    onSuccess={(user) => {
                      onAuthSuccess(user);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
