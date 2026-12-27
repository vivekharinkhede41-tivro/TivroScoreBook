import { Cloud, FolderCheck, HardDrive, Loader2, ShieldCheck } from 'lucide-react';
import { AppLogo } from '../common/AppLogo';
import tivroLogo from '../../assets/images/tivro_scorebook_logo_1798339223423.jpg';

interface GoogleSignInGateProps {
  onSignIn: () => void;
  onUsePhoneStorage: () => void;
  isSigningIn: boolean;
  notice?: string | null;
  connectedEmail?: string | null;
}

export function GoogleSignInGate({
  onSignIn,
  onUsePhoneStorage,
  isSigningIn,
  notice,
  connectedEmail,
}: GoogleSignInGateProps) {
  return (
    <div className="min-h-dvh bg-[#0B1220] text-[#F1F5F9] flex flex-col items-center justify-center p-4 sm:p-6 relative isolate">
      {/* Subtle Brand Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 -z-10 flex items-center justify-center overflow-hidden"
      >
        <img
          src={tivroLogo}
          alt=""
          className="w-[150px] sm:w-[190px] md:w-[220px] max-w-[45vw] aspect-square object-contain opacity-[0.03] mix-blend-lighten"
          draggable={false}
        />
      </div>

      <div className="w-full max-w-md rounded-3xl bg-[#131E33] border border-[#1E2E4A] p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="rounded-2xl bg-[#0B1220] border border-[#FACC15]/40 p-1.5 shadow-xl shadow-black/50">
            <AppLogo className="h-24 w-24 rounded-xl" />
          </div>
          <h1 className="mt-4 font-brand text-3xl sm:text-4xl font-extrabold tracking-tight leading-none">
            <span className="text-[#FACC15]">TIVRO</span>{' '}
            <span className="text-white">Scorebook</span>
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">
            {connectedEmail
              ? `Reconnect ${connectedEmail} to access your saved Google Drive records.`
              : 'Save every tournament, scorecard, and match file permanently in your own Google Drive.'}
          </p>
        </div>

        {/* Plain-language Benefits */}
        <div className="rounded-2xl bg-[#0B1220] border border-[#1E2E4A] p-4 space-y-3">
          <div className="flex items-start gap-3">
            <Cloud className="h-5 w-5 text-[#4ADE80] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">
                Stored in Your Google Account (Default)
              </p>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Uses your own Google Drive storage — stays permanent until you
                choose to delete it.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FolderCheck className="h-5 w-5 text-[#FACC15] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">
                Automatic Folder & Match Files
              </p>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Creates a <strong className="text-[#E2E8F0]">TIVRO Scorebook</strong> folder
                with dated record files for every match.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[#38BDF8] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">
                Private & Under Your Control
              </p>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Only accesses files created by TIVRO Scorebook. You can view,
                download, or delete old records anytime.
              </p>
            </div>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl bg-[#7F1D1D]/30 border border-[#DC2626]/60 px-4 py-3 text-xs font-medium text-[#FCA5A5] leading-relaxed">
            {notice}
          </div>
        )}

        {/* Official-Style Sign in with Google Button */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={isSigningIn}
            onClick={onSignIn}
            className="w-full min-h-[50px] px-4 rounded-full bg-white hover:bg-[#F8FAFC] active:bg-[#F1F5F9] disabled:opacity-70 text-[#1F1F1F] border border-[#747775]/40 shadow-md flex items-center justify-center gap-3 text-[15px] font-semibold transition-colors cursor-pointer"
          >
            {isSigningIn ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#4285F4]" />
            ) : (
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="h-5 w-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
                <path fill="none" d="M0 0h48v48H0z" />
              </svg>
            )}
            <span>{isSigningIn ? 'Connecting Google Drive...' : 'Sign in with Google'}</span>
          </button>

          <button
            type="button"
            onClick={onUsePhoneStorage}
            disabled={isSigningIn}
            className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#263859] text-sm font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center justify-center gap-2 transition-colors"
          >
            <HardDrive className="h-4 w-4 text-[#94A3B8]" />
            <span>Use Phone Storage Instead</span>
          </button>
        </div>

        <p className="text-[11px] text-center text-[#64748B] leading-relaxed">
          You can switch between Google Drive and Phone Storage anytime in Profile.
        </p>
      </div>
    </div>
  );
}
