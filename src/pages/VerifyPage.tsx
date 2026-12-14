import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { PublicCertificateRecord } from '../types';
import { verifyCertificateById } from '../utils/api';

export function VerifyPage() {
  const [certIdInput, setCertIdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchedId, setSearchedId] = useState('');
  const [result, setResult] = useState<PublicCertificateRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function lookupCertificate(idToSearch: string) {
    const cleanId = idToSearch.trim().toUpperCase();
    if (!cleanId) return;

    setLoading(true);
    setErrorMsg('');
    setSearchedId(cleanId);
    setResult(null);

    try {
      const res = await verifyCertificateById(cleanId);
      setResult(res.found ? res.certificate : null);
    } catch {
      setErrorMsg('Unable to verify certificate right now.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const idFromUrl = params.get('id');
    if (idFromUrl) {
      setCertIdInput(idFromUrl);
      lookupCertificate(idFromUrl);
    }
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    lookupCertificate(certIdInput);
  }

  return (
    <main className="container">
      <section className="card verify-card">
        <div className="pill-badge">
          <ShieldCheck size={15} />
          <span>Certificate Verification</span>
        </div>
        <h1>Verify a GDG Certificate</h1>
        <p className="muted">
          Enter the Certificate ID printed at the bottom of the certificate (for
          example, <code className="mono">GDG-VITAP-DW26-001</code>).
        </p>

        <form onSubmit={handleSubmit} className="verify-form">
          <input
            type="text"
            className="input"
            placeholder="GDG-VITAP-DW26-001"
            value={certIdInput}
            onChange={(e) => setCertIdInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Search size={16} />
            <span>{loading ? 'Checking...' : 'Verify'}</span>
          </button>
        </form>

        {errorMsg && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        {!loading && searchedId && !errorMsg && result && (
          <div className="verify-result valid">
            <div className="verified-pill">
              <CheckCircle2 size={16} />
              <span>Authentic Certificate</span>
            </div>
            <dl className="verify-details">
              <div>
                <dt>Recipient</dt>
                <dd>{result.name}</dd>
              </div>
              <div>
                <dt>Certificate ID</dt>
                <dd className="mono">{result.certificateId}</dd>
              </div>
              <div>
                <dt>Workshop</dt>
                <dd>{result.workshop}</dd>
              </div>
              <div>
                <dt>Organized By</dt>
                <dd>{result.chapter}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{result.date}</dd>
              </div>
            </dl>
          </div>
        )}

        {!loading && searchedId && !errorMsg && !result && (
          <div className="verify-result invalid">
            <AlertCircle size={20} className="icon-warn" />
            <div>
              <strong>No matching certificate found</strong>
              <p className="muted">
                We could not find a record for <code className="mono">{searchedId}</code>.
                Please double-check the ID and try again.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
