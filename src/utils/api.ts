import {
  AttendeeRecord,
  PublicCertificateRecord,
  SessionUser,
} from '../types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || 'Request failed.');
  }
  return data as T;
}

export function startGoogleLogin(nextPath = '/'): void {
  window.location.href = `/api/auth/google?next=${encodeURIComponent(nextPath)}`;
}

export async function fetchSession(): Promise<{
  authenticated: boolean;
  user: SessionUser | null;
}> {
  return apiFetch('/api/auth/me');
}

export async function logout(): Promise<void> {
  await apiFetch('/api/auth/logout', { method: 'POST' });
}

export async function fetchMyCertificate(): Promise<{
  found: boolean;
  certificate: AttendeeRecord | null;
}> {
  return apiFetch('/api/certificate');
}

export async function verifyCertificateById(certId: string): Promise<{
  found: boolean;
  certificate: PublicCertificateRecord | null;
}> {
  const res = await fetch(
    `/api/verify/${encodeURIComponent(certId.trim().toUpperCase())}`,
    { credentials: 'include' }
  );
  if (res.status === 404) {
    return { found: false, certificate: null };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || 'Verification failed.');
  }
  return data;
}

export async function fetchAdminAttendees(): Promise<{
  attendees: AttendeeRecord[];
}> {
  return apiFetch('/api/admin/attendees');
}

export async function importAdminAttendees(
  attendees: AttendeeRecord[]
): Promise<{ imported: number }> {
  return apiFetch('/api/admin/attendees/import', {
    method: 'POST',
    body: JSON.stringify({ attendees }),
  });
}

export async function deleteAdminAttendee(email: string): Promise<void> {
  await apiFetch(`/api/admin/attendees/${encodeURIComponent(email)}`, {
    method: 'DELETE',
  });
}
