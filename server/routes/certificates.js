import { Router } from 'express';
import { getDb } from '../firebaseAdmin.js';
import { requireAuth } from '../session.js';

const router = Router();

router.get('/certificate', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const email = req.user.email.trim().toLowerCase();
    const snap = await db.collection('attendees').doc(email).get();

    if (!snap.exists) {
      return res.json({ found: false, certificate: null });
    }

    const data = snap.data();
    if (!data?.attended) {
      return res.json({ found: false, certificate: null });
    }

    return res.json({
      found: true,
      certificate: {
        name: data.name,
        email: data.email,
        certificateId: data.certificateId,
        workshop: data.workshop,
        date: data.date,
        chapter: data.chapter,
        attended: true,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Unable to retrieve certificate.' });
  }
});

router.get('/verify/:certId', async (req, res) => {
  const certId = String(req.params.certId || '').trim().toUpperCase();
  if (!certId || certId.length > 64) {
    return res.status(400).json({ error: 'Invalid certificate ID.' });
  }

  try {
    const db = getDb();
    const snap = await db.collection('certificates').doc(certId).get();
    if (!snap.exists) {
      return res.status(404).json({ found: false, certificate: null });
    }

    const data = snap.data();
    return res.json({
      found: true,
      certificate: {
        certificateId: data.certificateId,
        name: data.name,
        workshop: data.workshop,
        date: data.date,
        chapter: data.chapter,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Unable to verify certificate.' });
  }
});

export default router;
