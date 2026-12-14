import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  LogOut,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { WORKSHOP_CONFIG } from '../config';
import { AttendeeRecord, SessionUser } from '../types';
import {
  ApiError,
  deleteAdminAttendee,
  fetchAdminAttendees,
  fetchSession,
  importAdminAttendees,
  logout,
  startGoogleLogin,
} from '../utils/api';
import { parseAttendeesCsv } from '../utils/csvParser';
import { renderCertificateDataUrl } from '../utils/certificateRenderer';

export function AdminPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  const [parsedRecords, setParsedRecords] = useState<AttendeeRecord[]>([]);
  const [skippedCount, setSkippedCount] = useState(0);
  const [existingRecords, setExistingRecords] = useState<AttendeeRecord[]>([]);
  const [loadingExisting, setLoadingExisting] = useState(false);

  const [singleName, setSingleName] = useState('');
  const [singleEmail, setSingleEmail] = useState('');

  const [previewName, setPreviewName] = useState('Devang Demo');
  const [previewImg, setPreviewImg] = useState('');

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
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
    renderCertificateDataUrl(
      previewName || 'Attendee Name',
      `${WORKSHOP_CONFIG.certPrefix}-001`
    )
      .then(setPreviewImg)
      .catch(() => {});
  }, [previewName]);

  async function loadExistingAttendees() {
    setLoadingExisting(true);
    setErrorMsg('');
    try {
      const res = await fetchAdminAttendees();
      setExistingRecords(res.attendees);
      setAuthorized(true);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setAuthorized(false);
      } else {
        setAuthorized(false);
      }
      setExistingRecords([]);
    } finally {
      setLoadingExisting(false);
    }
  }

  useEffect(() => {
    if (user) {
      loadExistingAttendees();
    } else {
      setAuthorized(null);
      setExistingRecords([]);
    }
  }, [user]);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    setErrorMsg('');
    setStatusMsg('');
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { records, skipped } = parseAttendeesCsv(text);
      setParsedRecords(records);
      setSkippedCount(skipped);
      if (records.length === 0) {
        setErrorMsg('No valid rows found in CSV.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse CSV.');
    }
  }

  async function importRecords(records: AttendeeRecord[]) {
    if (records.length === 0) return;
    setImporting(true);
    setErrorMsg('');
    setStatusMsg('');

    try {
      const res = await importAdminAttendees(records);
      setStatusMsg(`Imported ${res.imported} attendee(s).`);
      setParsedRecords([]);
      setSkippedCount(0);
      await loadExistingAttendees();
    } catch {
      setErrorMsg('Action denied or failed. Please try again.');
    } finally {
      setImporting(false);
    }
  }

  async function handleAddSingle(e: FormEvent) {
    e.preventDefault();
    const name = singleName.trim();
    const email = singleEmail.trim().toLowerCase();
    if (!name || !email.includes('@')) {
      setErrorMsg('Please enter a valid name and email.');
      return;
    }

    const nextNumber = existingRecords.length + 1;
    const certId = `${WORKSHOP_CONFIG.certPrefix}-${String(nextNumber).padStart(
      3,
      '0'
    )}`;

    await importRecords([
      {
        name,
        email,
        certificateId: certId,
        workshop: WORKSHOP_CONFIG.workshopTitle,
        date: WORKSHOP_CONFIG.workshopDate,
        chapter: WORKSHOP_CONFIG.chapterName,
        attended: true,
      },
    ]);

    setSingleName('');
    setSingleEmail('');
  }

  async function handleDelete(email: string) {
    setErrorMsg('');
    setStatusMsg('');
    try {
      await deleteAdminAttendee(email);
      setStatusMsg(`Removed ${email}.`);
      await loadExistingAttendees();
    } catch {
      setErrorMsg('Could not remove attendee.');
    }
  }

  async function handleSignOut() {
    await logout();
    setUser(null);
    setAuthorized(null);
    setExistingRecords([]);
  }

  if (!authReady || (user && authorized === null)) {
    return (
      <main className="container">
        <div className="card center-card">
          <div className="spinner" />
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="container">
        <section className="card hero-card">
          <h1>Sign In Required</h1>
          <p className="hero-subtitle">
            Please sign in with an authorized Google account to continue.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => startGoogleLogin('/admin')}
          >
            Sign in with Google
          </button>
        </section>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="container">
        <section className="card empty-card">
          <AlertCircle size={36} className="icon-warn" />
          <h2>Access Denied</h2>
          <p className="muted">
            You do not have permission to view this page.
          </p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleSignOut}
          >
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="container admin-stack">
      <div className="user-bar card">
        <div>
          <div className="user-name">Organizer Dashboard</div>
          <div className="user-email">Signed in as {user.email}</div>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleSignOut}
        >
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </div>

      {statusMsg && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      <section className="card">
        <div className="section-title">
          <Upload size={20} />
          <h2>1. Upload Attendee CSV</h2>
        </div>
        <p className="muted">
          Upload a <code className="mono">.csv</code> file with{' '}
          <strong>Name</strong> and <strong>Email</strong> columns.
        </p>

        <label className="file-drop">
          <input type="file" accept=".csv,text/csv" onChange={handleFileSelect} />
          <Upload size={22} />
          <span>Click to choose your attendees .csv file</span>
        </label>

        {parsedRecords.length > 0 && (
          <div className="csv-preview">
            <div className="csv-preview-header">
              <span>
                Ready to import <strong>{parsedRecords.length}</strong> attendee(s)
                {skippedCount > 0 ? ` (${skippedCount} skipped)` : ''}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={importing}
                onClick={() => importRecords(parsedRecords)}
              >
                {importing ? 'Uploading...' : 'Import Attendees'}
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Certificate ID</th>
                    <th>Name</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRecords.slice(0, 10).map((r) => (
                    <tr key={r.email}>
                      <td className="mono">{r.certificateId}</td>
                      <td>{r.name}</td>
                      <td>{r.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedRecords.length > 10 && (
                <p className="muted small-note">
                  Showing first 10 of {parsedRecords.length} rows.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-title">
          <Plus size={20} />
          <h2>2. Quick Add Single Attendee</h2>
        </div>
        <form onSubmit={handleAddSingle} className="inline-form">
          <input
            type="text"
            className="input"
            placeholder="Attendee Full Name"
            value={singleName}
            onChange={(e) => setSingleName(e.target.value)}
          />
          <input
            type="email"
            className="input"
            placeholder="attendee@gmail.com"
            value={singleEmail}
            onChange={(e) => setSingleEmail(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={importing}>
            Add Attendee
          </button>
        </form>
      </section>

      <section className="card">
        <div className="section-title">
          <Eye size={20} />
          <h2>3. Certificate Name Placement Preview</h2>
        </div>
        <p className="muted">
          Type any name below to verify how it sits on the certificate line.
        </p>
        <input
          type="text"
          className="input preview-input"
          value={previewName}
          onChange={(e) => setPreviewName(e.target.value)}
          placeholder="Type a sample name..."
        />
        {previewImg && (
          <div className="preview-frame">
            <img
              src={previewImg}
              alt="Certificate placement preview"
              className="cert-preview-img"
            />
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-title">
          <Users size={20} />
          <h2>4. Imported Attendees ({existingRecords.length})</h2>
        </div>
        {loadingExisting ? (
          <p className="muted">Loading attendees...</p>
        ) : existingRecords.length === 0 ? (
          <p className="muted">No attendees imported yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Certificate ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {existingRecords.map((r) => (
                  <tr key={r.email}>
                    <td className="mono">{r.certificateId}</td>
                    <td>{r.name}</td>
                    <td>{r.email}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => handleDelete(r.email)}
                        aria-label={`Remove ${r.email}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
