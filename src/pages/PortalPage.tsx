import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { WORKSHOP_CONFIG } from '../config';
import { AttendeeRecord, SessionUser } from '../types';
import {
  fetchMyCertificate,
  fetchSession,
  logout,
  startGoogleLogin,
} from '../utils/api';
import {
  downloadCertificatePdf,
  downloadCertificatePng,
  renderCertificateDataUrl,
} from '../utils/certificateRenderer';

interface PortalPageProps {
  onNavigate: (path: string) => void;
}

export function PortalPage({ onNavigate }: PortalPageProps) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(false);
  const [record, setRecord] = useState<AttendeeRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [downloading, setDownloading] = useState<'pdf' | 'png' | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('authError')) {
      setErrorMsg('Google Sign-In failed or was cancelled. Please try again.');
      window.history.replaceState({}, '', '/');
    }

    fetchSession()
      .then((res) => {
        setUser(res.authenticated ? res.user : null);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setAuthReady(true);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadCertificate() {
      setLoadingRecord(true);
      setErrorMsg('');
      setRecord(null);
      setPreviewUrl('');

      try {
        const res = await fetchMyCertificate();
        if (cancelled) return;

        if (!res.found || !res.certificate) {
          setRecord(null);
          return;
        }

        setRecord(res.certificate);
        const url = await renderCertificateDataUrl(
          res.certificate.name,
          res.certificate.certificateId
        );
        if (!cancelled) {
          setPreviewUrl(url);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Unable to retrieve your certificate right now.');
        }
      } finally {
        if (!cancelled) {
          setLoadingRecord(false);
        }
      }
    }

    if (user) {
      loadCertificate();
    } else {
      setRecord(null);
      setPreviewUrl('');
    }

    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleSignOut() {
    setErrorMsg('');
    await logout();
    setUser(null);
    setRecord(null);
    setPreviewUrl('');
  }

  async function handleDownloadPdf() {
    if (!record) return;
    setDownloading('pdf');
    try {
      await downloadCertificatePdf(record.name, record.certificateId);
    } finally {
      setDownloading(null);
    }
  }

  async function handleDownloadPng() {
    if (!record) return;
    setDownloading('png');
    try {
      await downloadCertificatePng(record.name, record.certificateId);
    } finally {
      setDownloading(null);
    }
  }

  async function handleCopyVerifyLink() {
    if (!record) return;
    const url = `${window.location.origin}/verify?id=${encodeURIComponent(
      record.certificateId
    )}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  if (!authReady) {
    return (
      <main className="container">
        <div className="card center-card">
          <div className="spinner" />
          <p className="muted">Loading certificate portal...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="container">
        <section className="card hero-card">
          <div className="pill-badge">
            <span>{WORKSHOP_CONFIG.shortChapter}</span>
            <span className="pill-dot">•</span>
            <span>{WORKSHOP_CONFIG.workshopDate}</span>
          </div>
          <h1>Download Your Workshop Certificate</h1>
          <p className="hero-subtitle">
            Thank you for attending <strong>{WORKSHOP_CONFIG.workshopTitle}</strong>!
            Sign in with the Google account you used to register so we can verify
            your attendance and generate your personalized certificate.
          </p>

          {errorMsg && (
            <div className="alert alert-error">
              <AlertCircle size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-google"
              onClick={() => startGoogleLogin('/')}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate('/verify')}
            >
              <ShieldCheck size={18} />
              <span>Verify a Certificate ID</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <div className="user-bar card">
        <div className="user-info">
          {user.picture && (
            <img
              src={user.picture}
              alt={user.name || 'User avatar'}
              className="avatar"
              referrerPolicy="no-referrer"
            />
          )}
          <div>
            <div className="user-name">{user.name || 'Signed-in User'}</div>
            <div className="user-email">{user.email}</div>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </div>

      {loadingRecord && (
        <div className="card center-card">
          <div className="spinner" />
          <p className="muted">Verifying your attendance &amp; preparing certificate...</p>
        </div>
      )}

      {!loadingRecord && errorMsg && (
        <div className="card">
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        </div>
      )}

      {!loadingRecord && !errorMsg && !record && (
        <section className="card empty-card">
          <AlertCircle size={40} className="icon-warn" />
          <h2>No Certificate Found for {user.email}</h2>
          <p className="muted">
            This email address is not on the verified attendee list for{' '}
            <strong>{WORKSHOP_CONFIG.workshopTitle}</strong>. If you registered
            with a different Gmail or VIT-AP student email, try switching accounts.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => startGoogleLogin('/')}
            >
              <RefreshCw size={16} />
              <span>Switch Google Account</span>
            </button>
          </div>
        </section>
      )}

      {!loadingRecord && record && (
        <section className="card cert-card">
          <div className="cert-header">
            <div>
              <div className="verified-pill">
                <CheckCircle2 size={16} />
                <span>Attendance Verified</span>
              </div>
              <h2>{record.name}</h2>
              <p className="muted">
                Certificate ID:{' '}
                <code className="mono">{record.certificateId}</code>
              </p>
            </div>

            <div className="cert-actions">
              <button
                type="button"
                className="btn btn-primary"
                disabled={downloading !== null}
                onClick={handleDownloadPdf}
              >
                <Download size={18} />
                <span>
                  {downloading === 'pdf' ? 'Generating PDF...' : 'Download PDF'}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={downloading !== null}
                onClick={handleDownloadPng}
              >
                <FileImage size={18} />
                <span>
                  {downloading === 'png' ? 'Generating PNG...' : 'Download PNG'}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleCopyVerifyLink}
              >
                <Copy size={16} />
                <span>{copied ? 'Link Copied!' : 'Copy Verify Link'}</span>
              </button>
            </div>
          </div>

          <div className="preview-frame">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`Certificate for ${record.name}`}
                className="cert-preview-img"
              />
            ) : (
              <div className="center-card">
                <div className="spinner" />
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
