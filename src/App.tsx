import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthStorageProvider, useAuthStorage } from './context/AuthStorageContext';
import { ScorebookProvider, useScorebook } from './context/ScorebookContext';
import { GoogleSignInGate } from './components/auth/GoogleSignInGate';
import { HomePage } from './pages/HomePage';
import { CreateTournamentPage } from './pages/CreateTournamentPage';
import { TournamentDetailPage } from './pages/TournamentDetailPage';
import { CreateMatchPage } from './pages/CreateMatchPage';
import { MatchSetupPage } from './pages/MatchSetupPage';
import { LiveScoringPage } from './pages/LiveScoringPage';
import { SecondInningsSetupPage } from './pages/SecondInningsSetupPage';
import { MatchResultPage } from './pages/MatchResultPage';
import { MatchHistoryPage } from './pages/MatchHistoryPage';
import { ProfilePage } from './pages/ProfilePage';

function AppRoutes() {
  const {
    storageMode,
    setStorageMode,
    isCheckingAuth,
    needsAuth,
    isSigningIn,
    authNotice,
    user,
    signInWithGoogle,
  } = useAuthStorage();
  const { isLoadingCloud } = useScorebook();

  if (storageMode === 'drive' && isCheckingAuth) {
    return (
      <div className="min-h-dvh bg-[#0B1220] text-white flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="h-8 w-8 animate-spin text-[#4ADE80]" />
        <p className="text-sm font-medium text-[#CBD5E1]">
          Checking your Google account...
        </p>
      </div>
    );
  }

  if (storageMode === 'drive' && needsAuth) {
    return (
      <GoogleSignInGate
        isSigningIn={isSigningIn}
        notice={authNotice}
        connectedEmail={user?.email}
        onSignIn={() => void signInWithGoogle(true)}
        onUsePhoneStorage={() => setStorageMode('local')}
      />
    );
  }

  if (storageMode === 'drive' && isLoadingCloud) {
    return (
      <div className="min-h-dvh bg-[#0B1220] text-white flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="h-8 w-8 animate-spin text-[#4ADE80]" />
        <p className="text-sm font-medium text-[#CBD5E1]">
          Opening your TIVRO Scorebook folder in Google Drive...
        </p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tournaments/new" element={<CreateTournamentPage />} />
        <Route
          path="/tournaments/:tournamentId"
          element={<TournamentDetailPage />}
        />
        <Route
          path="/tournaments/:tournamentId/matches/new"
          element={<CreateMatchPage />}
        />
        <Route path="/matches/new" element={<CreateMatchPage />} />
        <Route path="/matches/:matchId/setup" element={<MatchSetupPage />} />
        <Route path="/matches/:matchId/live" element={<LiveScoringPage />} />
        <Route
          path="/matches/:matchId/second-innings"
          element={<SecondInningsSetupPage />}
        />
        <Route
          path="/matches/:matchId/result"
          element={<MatchResultPage />}
        />
        <Route path="/history" element={<MatchHistoryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthStorageProvider>
      <ScorebookProvider>
        <AppRoutes />
      </ScorebookProvider>
    </AuthStorageProvider>
  );
}
