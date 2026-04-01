const express = require('express');
const router  = express.Router();
const db      = require('../../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// ── All routes require authentication ──────────────────────────────────────
router.use(authMiddleware);

// ────────────────────────────────────────────────────────────────────────────
// POST /api/feedback
// Employee submits a satisfaction feedback for a RESOLVED ticket
// ────────────────────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  const userId = req.userId;
  const { ticket_id, note, commentaire } = req.body;

  if (!ticket_id || !note) {
    return res.status(400).json({ error: 'ticket_id et note sont obligatoires.' });
  }

  const noteVal = parseInt(note, 10);
  if (isNaN(noteVal) || noteVal < 1 || noteVal > 5) {
    return res.status(400).json({ error: 'La note doit être comprise entre 1 et 5.' });
  }

  // Verify ticket belongs to user AND is resolved/closed
  const checkSql = `
    SELECT id, technicien_id, categorie_id
    FROM tickets
    WHERE id = ? AND utilisateur_id = ? AND statut IN ('RESOLU', 'FERME')
    LIMIT 1
  `;

  try {
    const [rows] = await db.query(checkSql, [ticket_id, userId]);
    if (!rows || rows.length === 0) {
      return res.status(403).json({
        error: 'Ticket introuvable, déjà évalué, ou pas encore résolu.'
      });
    }

    const ticket = rows[0];

    const insertSql = `
      INSERT INTO feedbacks (ticket_id, utilisateur_id, technicien_id, note, commentaire)
      VALUES (?, ?, ?, ?, ?)
    `;
    try {
      const [result] = await db.query(
        insertSql,
        [ticket_id, userId, ticket.technicien_id || null, noteVal, commentaire || null]
      );
      res.status(201).json({ id: result.insertId, message: 'Merci pour votre retour !' });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'Vous avez déjà évalué ce ticket.' });
      }
      return res.status(500).json({ error: err.message });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// GET /api/feedback/my-tickets
// Returns which of the current user's resolved tickets already have feedback
// ────────────────────────────────────────────────────────────────────────────
router.get('/my-tickets', async (req, res) => {
  const userId = req.userId;

  const sql = `
    SELECT t.id AS ticket_id, f.id AS feedback_id, f.note
    FROM tickets t
    LEFT JOIN feedbacks f ON f.ticket_id = t.id AND f.utilisateur_id = t.utilisateur_id
    WHERE t.utilisateur_id = ? AND t.statut IN ('RESOLU', 'FERME')
  `;

  try {
    const [rows] = await db.query(sql, [userId]);
    res.json(rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// Admin-only routes
// ────────────────────────────────────────────────────────────────────────────
router.use(roleMiddleware(['admin']));

// GET /api/feedback  — All feedbacks with details
router.get('/', async (req, res) => {
  const sql = `
    SELECT
      f.id,
      f.note,
      f.commentaire,
      f.date_creation,
      t.id             AS ticket_id,
      t.titre          AS ticket_titre,
      c.nom            AS categorie,
      e1.prenom        AS employe_prenom,
      e1.nom           AS employe_nom,
      e1.email         AS employe_email,
      e2.prenom        AS technicien_prenom,
      e2.nom           AS technicien_nom
    FROM feedbacks f
    LEFT JOIN tickets   t  ON f.ticket_id      = t.id
    LEFT JOIN categories c ON t.categorie_id   = c.id
    LEFT JOIN employes  e1 ON f.utilisateur_id = e1.id
    LEFT JOIN employes  e2 ON f.technicien_id  = e2.id
    ORDER BY f.date_creation DESC
  `;

  try {
    const [rows] = await db.query(sql);
    res.json(rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/feedback/stats  — Aggregated KPIs for the admin dashboard
router.get('/stats', async (req, res) => {
  const queries = {
    // Overall KPIs
    overall: `
      SELECT
        COUNT(*)                               AS total_feedbacks,
        ROUND(AVG(note), 2)                    AS moyenne_generale,
        COUNT(CASE WHEN note = 5 THEN 1 END)   AS note_5,
        COUNT(CASE WHEN note = 4 THEN 1 END)   AS note_4,
        COUNT(CASE WHEN note = 3 THEN 1 END)   AS note_3,
        COUNT(CASE WHEN note = 2 THEN 1 END)   AS note_2,
        COUNT(CASE WHEN note = 1 THEN 1 END)   AS note_1
      FROM feedbacks
    `,
    // Average per category
    byCategory: `
      SELECT c.nom AS categorie, ROUND(AVG(f.note), 2) AS moyenne, COUNT(f.id) AS total
      FROM feedbacks f
      LEFT JOIN tickets t ON f.ticket_id = t.id
      LEFT JOIN categories c ON t.categorie_id = c.id
      GROUP BY t.categorie_id, c.nom
      ORDER BY moyenne DESC
    `,
    // Average per technician
    byTechnician: `
      SELECT
        e.prenom, e.nom,
        ROUND(AVG(f.note), 2) AS moyenne,
        COUNT(f.id)           AS total
      FROM feedbacks f
      LEFT JOIN employes e ON f.technicien_id = e.id
      WHERE f.technicien_id IS NOT NULL
      GROUP BY f.technicien_id
      ORDER BY moyenne DESC
    `,
    // Monthly trend (last 6 months)
    monthly: `
      SELECT
        DATE_FORMAT(date_creation, '%Y-%m')  AS mois,
        DATE_FORMAT(date_creation, '%b')     AS mois_label,
        ROUND(AVG(note), 2)                  AS moyenne,
        COUNT(*)                             AS total
      FROM feedbacks
      WHERE date_creation >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(date_creation, '%Y-%m'), DATE_FORMAT(date_creation, '%b')
      ORDER BY mois ASC
    `
  };

  const result = {};
  const keys  = Object.keys(queries);

  try {
    for (const key of keys) {
      const [rows] = await db.query(queries[key]);
      result[key] = key === 'overall' ? rows[0] : rows;
    }
    res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
