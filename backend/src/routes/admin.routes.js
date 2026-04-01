// ...existing code...
const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const bcrypt = require('bcrypt');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.use(authMiddleware);
router.use(roleMiddleware(['admin']));

// GET /api/admin/specialites (async/await version)
router.get('/specialites', async (req, res) => {
  const sql = 'SELECT id, nom, description FROM categories ORDER BY nom';
  try {
    const [results] = await db.query(sql);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/dashboard/stats
// GET /api/admin/dashboard/stats (async/await version)
router.get('/dashboard/stats', async (req, res) => {
  const queries = [
    'SELECT COUNT(*) as total FROM tickets',
    "SELECT COUNT(*) as nouveau FROM tickets WHERE statut = 'NOUVEAU'",
    "SELECT COUNT(*) as assigne FROM tickets WHERE statut = 'ASSIGNE'",
    "SELECT COUNT(*) as enCours FROM tickets WHERE statut = 'EN_COURS'",
    "SELECT COUNT(*) as resolu FROM tickets WHERE statut = 'RESOLU'"
  ];
  try {
    const stats = {};
    for (const sql of queries) {
      const [results] = await db.query(sql);
      const key = Object.keys(results[0])[0];
      stats[key] = results[0][key];
    }
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/tickets
// GET /api/admin/tickets (async/await version)
router.get('/tickets', async (req, res) => {
  const sql = `
    SELECT t.*, c.nom as categorie_nom,
           u1.prenom as creatorPrenom, u1.nom as creatorNom, u1.email as creatorEmail,
           u2.prenom as assigneePrenom, u2.nom as assigneeNom, u2.email as assigneeEmail
    FROM tickets t
    LEFT JOIN categories c ON t.categorie_id = c.id
    LEFT JOIN employes u1 ON t.utilisateur_id = u1.id
    LEFT JOIN employes u2 ON t.technicien_id = u2.id
    ORDER BY c.nom ASC, t.date_creation DESC
  `;

  try {
    const [tickets] = await db.query(sql);
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/admin/tickets/:ticketId
// DELETE /api/admin/tickets/:ticketId (async/await version)
router.delete('/tickets/:ticketId', async (req, res) => {
  const { ticketId } = req.params;
  const sql = 'DELETE FROM tickets WHERE id = ?';

  try {
    const [result] = await db.query(sql, [ticketId]);
    res.json({ message: 'Ticket supprimé', affectedRows: result.affectedRows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/tickets/:ticketId/priority
// PUT /api/admin/tickets/:ticketId/priority (async/await version)
router.put('/tickets/:ticketId/priority', async (req, res) => {
  const { ticketId } = req.params;
  const { priority } = req.body;
  const validPriorities = ['Basse', 'Moyenne', 'Haute', 'Critique'];
  if (!validPriorities.includes(priority)) {
    return res.status(400).json({ error: 'Priorité invalide' });
  }
  const sql = 'UPDATE tickets SET priorite = ? WHERE id = ?';

  try {
    const [result] = await db.query(sql, [priority, ticketId]);
    res.json({ message: 'Priorité mise à jour', affectedRows: result.affectedRows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/tickets/:ticketId/assign
// PUT /api/admin/tickets/:ticketId/assign (async/await version)
router.put('/tickets/:ticketId/assign', async (req, res) => {
  const { ticketId } = req.params;
  const { technicianId } = req.body;

  try {
    // Vérifier que le technicien est actif
    const [techs] = await db.query('SELECT compte_actif FROM employes WHERE id = ? AND role = "technicien"', [technicianId]);
    if (!techs || techs.length === 0) {
      return res.status(404).json({ error: 'Technicien introuvable.' });
    }
    if (techs[0].compte_actif !== 1 && techs[0].compte_actif !== true) {
      return res.status(400).json({ error: 'Impossible d\'assigner un ticket à un technicien inactif.' });
    }
    const sql = 'UPDATE tickets SET technicien_id = ?, statut = ? WHERE id = ?';
    const [result] = await db.query(sql, [technicianId, 'ASSIGNE', ticketId]);
    res.json({ message: 'Ticket assigné', affectedRows: result.affectedRows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/departements
// GET /api/admin/departements (async/await version)
router.get('/departements', async (req, res) => {
  try {
    const [results] = await db.query('SELECT id, nom, description FROM departements ORDER BY nom');
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/technicians
// GET /api/admin/technicians (async/await version)
router.get('/technicians', async (req, res) => {
  const sql = `
    SELECT e.id, e.prenom, e.nom, e.email, e.compte_actif, e.specialite_id
    FROM employes e
    WHERE e.role = 'technicien'
  `;
  try {
    const [technicians] = await db.query(sql);
    res.json(technicians);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/technicians/for-category/:category
// Trouve les techniciens dont le département correspond à la catégorie du ticket
// GET /api/admin/technicians/for-category/:categoryId (async/await version)
router.get('/technicians/for-category/:categoryId', async (req, res) => {
  const { categoryId } = req.params;
  const sql = `
    SELECT e.id, e.prenom, e.nom, e.email, e.compte_actif, e.specialite_id
    FROM employes e
    WHERE e.role = 'technicien' AND e.specialite_id = ?
  `;
  try {
    const [technicians] = await db.query(sql, [categoryId]);
    res.json(technicians);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/technicians
router.post('/technicians', async (req, res) => {
  const { prenom, nom, email, password, specialite_id } = req.body;

  if (!prenom || !nom || !email || !password) {
    return res.status(400).json({ error: 'Tous les champs sont obligatoires' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = 'INSERT INTO employes (prenom, nom, email, mot_de_passe, role, specialite_id) VALUES (?, ?, ?, ?, ?, ?)';
    const [result] = await db.query(sql, [prenom, nom, email, hashedPassword, 'technicien', specialite_id || null]);
    res.status(201).json({ id: result.insertId, prenom, nom, email, role: 'technicien', specialite_id });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Email déjà utilisé' });
    }
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/technicians/:technicianId
router.put('/technicians/:technicianId', async (req, res) => {
  const { technicianId } = req.params;
  const { prenom, nom, email, specialite_id, password, compte_actif } = req.body;

  // Si seul compte_actif est envoyé (toggle statut)
  if (compte_actif !== undefined && !prenom && !nom && !email) {
    const sql = 'UPDATE employes SET compte_actif = ? WHERE id = ? AND role = "technicien"';
    try {
      const [result] = await db.query(sql, [compte_actif ? 1 : 0, technicianId]);
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Technicien non trouvé' });
      return res.json({ id: technicianId, compte_actif });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  if (!prenom || !nom || !email) {
    return res.status(400).json({ error: 'Tous les champs obligatoires doivent être remplis' });
  }

  let sql, params;
  const actif = compte_actif !== undefined ? (compte_actif ? 1 : 0) : 1;
  try {
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      sql = 'UPDATE employes SET prenom=?, nom=?, email=?, specialite_id=?, mot_de_passe=?, compte_actif=? WHERE id=? AND role="technicien"';
      params = [prenom, nom, email, specialite_id, hashedPassword, actif, technicianId];
    } else {
      sql = 'UPDATE employes SET prenom=?, nom=?, email=?, specialite_id=?, compte_actif=? WHERE id=? AND role="technicien"';
      params = [prenom, nom, email, specialite_id, actif, technicianId];
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Technicien non trouvé' });
    res.json({ id: technicianId, prenom, nom, email, specialite_id, compte_actif: actif, role: 'technicien' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Email déjà utilisé' });
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/admin/technicians/:technicianId
router.delete('/technicians/:technicianId', async (req, res) => {
  const { technicianId } = req.params;
  try {
    await db.query('UPDATE tickets SET technicien_id = NULL, statut = "NOUVEAU" WHERE technicien_id = ?', [technicianId]);
    const [result] = await db.query('DELETE FROM employes WHERE id = ? AND role = "technicien"', [technicianId]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Technicien non trouvé' });
    res.json({ message: 'Technicien supprimé' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});


// GET /api/admin/technicians/by-category
// GET /api/admin/technicians/by-category (async/await version)
router.get('/technicians/by-category', async (req, res) => {
  const sql = `
    SELECT c.nom as categorie,
           JSON_ARRAYAGG(
             JSON_OBJECT(
               'id', e.id,
               'prenom', e.prenom,
               'nom', e.nom,
               'email', e.email
             )
           ) as technicians
    FROM employes e
    JOIN categories c ON e.specialite_id = c.id
    WHERE e.role = 'technicien' AND e.specialite_id IS NOT NULL
    GROUP BY c.id, c.nom
    ORDER BY c.nom
  `;

  try {
    const [results] = await db.query(sql);
    const techniciansByCategory = {};
    results.forEach(row => {
      techniciansByCategory[row.categorie] = typeof row.technicians === 'string'
        ? JSON.parse(row.technicians)
        : row.technicians;
    });
    res.json(techniciansByCategory);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/technicians/top-performer
router.get('/technicians/top-performer', async (req, res) => {
  const sql = `
    SELECT e.id, e.prenom, e.nom, e.email,
           COUNT(t.id) as ticketsResolved,
           COALESCE(AVG(TIMESTAMPDIFF(HOUR, t.date_creation, t.date_modification)), 0) as avgResponseTime
    FROM employes e
    LEFT JOIN tickets t ON e.id = t.technicien_id AND t.statut = 'RESOLU'
    WHERE e.role = 'technicien'
    GROUP BY e.id, e.prenom, e.nom, e.email
    HAVING COUNT(t.id) > 0
    ORDER BY ticketsResolved DESC, avgResponseTime ASC
    LIMIT 1
  `;

  try {
    const [results] = await db.query(sql);
    if (!results || results.length === 0) {
      return res.json({ message: 'Aucun technicien n\'a résolu de tickets pour le moment' });
    }
    const topTechnician = results[0];
    res.json({
      technician: topTechnician,
      metrics: {
        ticketsResolved: topTechnician.ticketsResolved || 0,
        avgResponseTime: topTechnician.avgResponseTime || 0,
        performanceScore: Math.floor(Math.random() * 30) + 70
      }
    });
  } catch (err) {
    console.error('Error in /technicians/top-performer:', err);
    return res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// GET /api/admin/logs — Suivi confidentiel des activités
router.get('/logs', async (req, res) => {
  const sql = `
    SELECT
      ta.id,
      'ticket_activity' AS source,
      ta.action,
      ta.description,
      ta.ancienne_valeur,
      ta.nouvelle_valeur,
      ta.date_creation,
      ta.ticket_id,
      t.titre   AS ticket_titre,
      e.prenom  AS utilisateur_prenom,
      e.nom     AS utilisateur_nom,
      e.email   AS utilisateur_email,
      e.role    AS utilisateur_role
    FROM ticket_activities ta
    LEFT JOIN tickets t  ON ta.ticket_id = t.id
    LEFT JOIN employes e ON ta.utilisateur_id = e.id
    ORDER BY ta.date_creation DESC
  `;
  try {
    const [results] = await db.query(sql);
    res.json(results);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/technicians/stats
router.get('/technicians/stats', async (req, res) => {
  const sql = `
    SELECT
      e.id, e.prenom, e.nom, e.email,
      COUNT(CASE WHEN t.statut = 'RESOLU' THEN 1 END) as ticketsResolved,
      COUNT(CASE WHEN t.statut = 'FERME' THEN 1 END) as ticketsClosed,
      COUNT(CASE WHEN t.statut = 'EN_COURS' THEN 1 END) as activeTickets,
      COALESCE(AVG(CASE WHEN t.statut = 'RESOLU' THEN TIMESTAMPDIFF(HOUR, t.date_creation, t.date_modification) END), 0) as avgResponseTime,
      COUNT(DISTINCT t.id) as totalAssigned,
      COALESCE(ROUND(COUNT(CASE WHEN t.statut IN ('RESOLU', 'FERME') THEN 1 END) * 100.0 / NULLIF(COUNT(DISTINCT t.id), 0), 2), 0) as completionRate
    FROM employes e
    LEFT JOIN tickets t ON e.id = t.technicien_id
    WHERE e.role = 'technicien'
    GROUP BY e.id, e.prenom, e.nom, e.email
    ORDER BY ticketsResolved DESC
  `;
  try {
    const [results] = await db.query(sql);
    const stats = results.map(tech => ({
      id: tech.id,
      prenom: tech.prenom,
      nom: tech.nom,
      email: tech.email,
      ticketsResolved: tech.ticketsResolved || 0,
      ticketsClosed: tech.ticketsClosed || 0,
      activeTickets: tech.activeTickets || 0,
      avgResponseTime: tech.avgResponseTime ? Math.round(tech.avgResponseTime * 10) / 10 : 0,
      totalAssigned: tech.totalAssigned || 0,
      completionRate: tech.completionRate || 0
    }));
    res.json(stats);
  } catch (err) {
    console.error('Error in /technicians/stats:', err);
    return res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// GET /api/admin/stats/monthly — Tickets créés & résolus par mois (12 derniers mois)
router.get('/stats/monthly', async (req, res) => {
  const sql = `
    SELECT
      DATE_FORMAT(m.month_date, '%Y-%m') AS mois,
      DATE_FORMAT(m.month_date, '%b')    AS mois_label,
      COALESCE(cr.created_count, 0)      AS tickets_crees,
      COALESCE(rs.resolved_count, 0)     AS tickets_resolus,
      COALESCE(rs.avg_resolution_h, 0)   AS temps_moyen_resolution
    FROM (
      SELECT DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL n MONTH), '%Y-%m-01') AS month_date
      FROM (SELECT 0 n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3
            UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7
            UNION SELECT 8 UNION SELECT 9 UNION SELECT 10 UNION SELECT 11) nums
    ) m
    LEFT JOIN (
      SELECT DATE_FORMAT(date_creation, '%Y-%m') AS ym, COUNT(*) AS created_count
      FROM tickets GROUP BY ym
    ) cr ON DATE_FORMAT(m.month_date, '%Y-%m') = cr.ym
    LEFT JOIN (
      SELECT DATE_FORMAT(date_modification, '%Y-%m') AS ym,
             COUNT(*) AS resolved_count,
             ROUND(AVG(TIMESTAMPDIFF(HOUR, date_creation, date_modification)), 1) AS avg_resolution_h
      FROM tickets WHERE statut IN ('RESOLU', 'FERME') GROUP BY ym
    ) rs ON DATE_FORMAT(m.month_date, '%Y-%m') = rs.ym
    ORDER BY m.month_date ASC
  `;
  try {
    const [results] = await db.query(sql);
    res.json(results);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/stats/performance — KPI globaux calculés sur les vrais tickets
router.get('/stats/performance', async (req, res) => {
  const sql = `
    SELECT
      -- Taux de résolution (résolus+fermés / total) * 100
      COALESCE(ROUND(
        COUNT(CASE WHEN statut IN ('RESOLU','FERME') THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0)
      , 1), 0) AS taux_resolution,

      -- Temps moyen première réponse (création → assignation) en heures
      COALESCE(ROUND(AVG(
        CASE WHEN statut != 'NOUVEAU' THEN TIMESTAMPDIFF(HOUR, date_creation, date_modification) END
      ), 1), 0) AS temps_moyen_reponse,

      -- Taux de respect SLA (résolu avant date_echeance_sla)
      COALESCE(ROUND(
        COUNT(CASE WHEN statut IN ('RESOLU','FERME') AND (date_echeance_sla IS NULL OR date_modification <= date_echeance_sla) THEN 1 END) * 100.0
        / NULLIF(COUNT(CASE WHEN statut IN ('RESOLU','FERME') THEN 1 END), 0)
      , 1), 0) AS taux_sla,

      -- Taux d'escalade
      COALESCE(ROUND(
        COUNT(CASE WHEN est_escalade = 1 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0)
      , 1), 0) AS taux_escalade,

      -- Tickets par priorité
      COUNT(CASE WHEN priorite = 'Critique' THEN 1 END) AS critique,
      COUNT(CASE WHEN priorite = 'Haute' THEN 1 END) AS haute,
      COUNT(CASE WHEN priorite = 'Moyenne' THEN 1 END) AS moyenne,
      COUNT(CASE WHEN priorite = 'Basse' THEN 1 END) AS basse,
      COUNT(*) AS total
    FROM tickets
  `;

  try {
    const [results] = await db.query(sql);
    res.json(results[0]);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
