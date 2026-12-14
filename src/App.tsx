import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { PortalPage } from './pages/PortalPage';
import { VerifyPage } from './pages/VerifyPage';
import { AdminPage } from './pages/AdminPage';
import { WORKSHOP_CONFIG } from './config';

function normalizePath(pathname: string): string {
  if (pathname.startsWith('/verify')) return '/verify';
  if (pathname.startsWith('/admin')) return '/admin';
  return '/';
}

export function App() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPopState = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigate(nextPath: string) {
    const normalized = normalizePath(nextPath);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      <Navbar currentPath={path} onNavigate={navigate} />
      {path === '/' && <PortalPage onNavigate={navigate} />}
      {path === '/verify' && <VerifyPage />}
      {path === '/admin' && <AdminPage />}
      <footer className="footer">
        <span>{WORKSHOP_CONFIG.chapterName}</span>
        <span>•</span>
        <span>{WORKSHOP_CONFIG.workshopTitle}</span>
      </footer>
    </div>
  );
}

export default App;
