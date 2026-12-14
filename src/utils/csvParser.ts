import { WORKSHOP_CONFIG } from '../config';
import { AttendeeRecord } from '../types';

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  for (const candidate of candidates) {
    const idx = normalized.findIndex((h) => h === candidate || h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseAttendeesCsv(csvText: string): {
  records: AttendeeRecord[];
  skipped: number;
} {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { records: [], skipped: 0 };
  }

  const headers = splitCsvLine(lines[0]);
  const nameIdx = findColumnIndex(headers, ['fullname', 'name', 'participant', 'attendee']);
  const emailIdx = findColumnIndex(headers, ['emailaddress', 'email', 'mail']);
  const certIdx = findColumnIndex(headers, ['certificateid', 'certid', 'id']);

  if (nameIdx === -1 || emailIdx === -1) {
    throw new Error(
      'CSV must include "Name" and "Email" columns in the first row.'
    );
  }

  const seenEmails = new Set<string>();
  const records: AttendeeRecord[] = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const rawName = (cols[nameIdx] ?? '').trim();
    const rawEmail = (cols[emailIdx] ?? '').trim().toLowerCase();

    if (!rawName || !rawEmail || !rawEmail.includes('@') || seenEmails.has(rawEmail)) {
      skipped += 1;
      continue;
    }

    seenEmails.add(rawEmail);
    const serial = String(records.length + 1).padStart(3, '0');
    const customId = certIdx !== -1 ? (cols[certIdx] ?? '').trim() : '';

    records.push({
      name: rawName,
      email: rawEmail,
      certificateId: customId || `${WORKSHOP_CONFIG.certPrefix}-${serial}`,
      workshop: WORKSHOP_CONFIG.workshopTitle,
      date: WORKSHOP_CONFIG.workshopDate,
      chapter: WORKSHOP_CONFIG.chapterName,
      attended: true,
    });
  }

  return { records, skipped };
}
