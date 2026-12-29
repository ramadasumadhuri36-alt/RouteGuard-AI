import { useCallback, useEffect, useState } from 'react';
import { LandingPage } from './components/Landing/LandingPage';
import { SplashScreen } from './components/Splash/SplashScreen';
import { DashboardApp } from './DashboardApp';
import { useTheme } from './hooks/useTheme';

const VALID_VIEWS = new Set(['dashboard', 'planner', 'alerts', 'reports', 'methodology']);

function resolveRouteFromLocation() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  const initialView = VALID_VIEWS.has(viewParam) ? viewParam : 'dashboard';

  if (path === '/dashboard' || path.startsWith('/dashboard/')) {
    return { page: 'dashboard', view: initialView };
  }
  return { page: 'landing', view: 'dashboard' };
}

export default function App() {
  const [route, setRoute] = useState(resolveRouteFromLocation);
  const [showSplash, setShowSplash] = useState(() => resolveRouteFromLocation().page === 'landing');
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const openDashboard = useCallback((view = 'dashboard') => {
    const nextView = VALID_VIEWS.has(view) ? view : 'dashboard';
    const nextUrl = nextView === 'dashboard' ? '/dashboard' : `/dashboard?view=${nextView}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    setShowSplash(false);
    setRoute({ page: 'dashboard', view: nextView });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goHome = useCallback(() => {
    if (window.location.pathname !== '/' || window.location.search !== '') {
      window.history.pushState({}, '', '/');
    }
    setRoute({ page: 'landing', view: 'dashboard' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (route.page === 'dashboard') {
    return (
      <DashboardApp
        initialView={route.view}
        onGoHome={goHome}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <LandingPage
        onGetStarted={() => openDashboard('dashboard')}
        onOpenView={openDashboard}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    </>
  );
}
