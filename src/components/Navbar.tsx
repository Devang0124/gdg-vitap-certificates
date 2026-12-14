import { Award, ShieldCheck } from 'lucide-react';
import { WORKSHOP_CONFIG } from '../config';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="gdg-accent-bar" />
      <div className="navbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('/')}
        >
          <span className="gdg-brackets" aria-hidden="true">
            <span className="dot-blue">&lt;</span>
            <span className="dot-green">&gt;</span>
          </span>
          <div className="brand-text">
            <span className="brand-title">{WORKSHOP_CONFIG.shortChapter}</span>
            <span className="brand-subtitle">{WORKSHOP_CONFIG.workshopTitle}</span>
          </div>
        </button>

        <nav className="nav-links" aria-label="Primary">
          <button
            type="button"
            className={`nav-link ${currentPath === '/' ? 'active' : ''}`}
            onClick={() => onNavigate('/')}
          >
            <Award size={16} />
            <span>My Certificate</span>
          </button>
          <button
            type="button"
            className={`nav-link ${currentPath === '/verify' ? 'active' : ''}`}
            onClick={() => onNavigate('/verify')}
          >
            <ShieldCheck size={16} />
            <span>Verify ID</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
