import { Router } from 'express';
import { SERVER_CONFIG } from '../config.js';
import { getDb } from '../firebaseAdmin.js';
import { requireAdmin } from '../session.js';

const router = Router();

router.use(requireAdmin);

router.get('/attendees', async (_req, res) => {
  try {
    const db = getDb();
    const snap = await db
      .collection('attendees')
      .orderBy('certificateId')
      .get();

    const attendees = snap.docs.map((doc) => doc.data());
    return res.json({ attendees });
  } catch {
    return res.status(500).json({ error: 'Unable to load attendees.' });
  }
});

router.post('/attendees/import', async (req, res) => {
  const incoming = req.body?.attendees;
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return res.status(400).json({ error: 'Attendee list is empty.' });
  }

  try {
    const db = getDb();
    const cleanRecords = [];
    const seen = new Set();

    for (let i = 0; i < incoming.length; i += 1) {
      const row = incoming[i];
      const name = String(row?.name || '').trim();
      const email = String(row?.email || '').trim().toLowerCase();
      if (!name || !email.includes('@') || seen.has(email)) continue;

      seen.add(email);
      const certId = String(row?.certificateId || '').trim().toUpperCase();
      if (!certId) continue;

      cleanRecords.push({
        name,
        email,
        certificateId: certId,
        workshop: SERVER_CONFIG.workshopTitle,
        date: SERVER_CONFIG.workshopDate,
        chapter: SERVER_CONFIG.chapterName,
        attended: true,
      });
    }

    if (cleanRecords.length === 0) {
      return res.status(400).json({ error: 'No valid attendee rows provided.' });
    }

    const chunkSize = 200;
    for (let i = 0; i < cleanRecords.length; i += chunkSize) {
      const batch = db.batch();
      const chunk = cleanRecords.slice(i, i + chunkSize);

      for (const rec of chunk) {
        batch.set(db.collection('attendees').doc(rec.email), rec);
        batch.set(db.collection('certificates').doc(rec.certificateId), {
          certificateId: rec.certificateId,
          name: rec.name,
          workshop: rec.workshop,
          date: rec.date,
          chapter: rec.chapter,
        });
      }

      await batch.commit();
    }

    return res.json({ imported: cleanRecords.length });
  } catch {
    return res.status(500).json({ error: 'Import failed.' });
  }
});

router.delete('/attendees/:email', async (req, res) => {
  const email = String(req.params.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Invalid email.' });
  }

  try {
    const db = getDb();
    const docRef = db.collection('attendees').doc(email);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(404).json({ error: 'Attendee not found.' });
    }

    const certId = snap.data()?.certificateId;
    const batch = db.batch();
    batch.delete(docRef);
    if (certId) {
      batch.delete(db.collection('certificates').doc(certId));
    }
    await batch.commit();

    return res.json({ deleted: true });
  } catch {
    return res.status(500).json({ error: 'Unable to delete attendee.' });
  }
});

export default router;
