import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import AuthScreen, { type AuthMode } from './components/AuthScreen';
import HomePage from './components/HomePage';
import { fetchCurrentUser, logoutUser } from './lib/api';
import type { UserProfile } from './types/auth';

function getInitialAuthMode(): AuthMode {
  if (typeof window !== 'undefined' && window.location.pathname === '/login') {
    return 'login';
  }
  return 'register';
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>(getInitialAuthMode);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        if (currentUser && window.location.pathname !== '/') {
          window.history.replaceState({}, '', '/');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const handlePopState = () => {
      if (window.location.pathname === '/login') {
        setAuthMode('login');
      } else if (window.location.pathname === '/register') {
        setAuthMode('register');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      active = false;
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleModeChange = (mode: AuthMode) => {
    setAuthMode(mode);
    const targetPath = mode === 'login' ? '/login' : '/register';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const handleAuthSuccess = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setAuthMode('login');
    if (window.location.pathname !== '/login') {
      window.history.pushState({}, '', '/login');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-8 space-y-4">
          <div className="h-5 w-24 rounded bg-slate-200 animate-pulse" />
          <div className="h-8 w-3/4 rounded bg-slate-200 animate-pulse" />
          <div className="h-4 w-full rounded bg-slate-100 animate-pulse" />
          <div className="h-11 w-full rounded-lg bg-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {user ? (
        <motion.div
          key="home"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          <HomePage user={user} onUserUpdated={setUser} onLogout={handleLogout} />
        </motion.div>
      ) : (
        <motion.div
          key="auth"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          <AuthScreen
            mode={authMode}
            onModeChange={handleModeChange}
            onAuthSuccess={handleAuthSuccess}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
