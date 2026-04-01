// Update ticket details (titre, description, categorie_id, type_panne, priorite)
exports.updateTicket = async (req, res) => {
  const { titre, description, categorie_id, type_panne, priorite } = req.body;
  if (!titre || !description || !categorie_id) {
    return res.status(400).json({ error: 'Titre, description et catégorie sont obligatoires' });
  }
  try {
    const [result] = await db.query(
      'UPDATE tickets SET titre = ?, description = ?, categorie_id = ?, type_panne = ?, priorite = ?, date_modification = NOW() WHERE id = ?',
      [titre, description, categorie_id, type_panne || null, priorite, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    res.json({ message: 'Ticket modifié avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
const db = require('../../config/database');
const { sendAssignmentEmail, sendResolutionEmail, sendEscalationEmail } = require('../services/emailService');

// All database queries now use async/await and promises.
// This is required because db is configured with .promise() in database.js.
// Each exported function is now async, and all db.query calls use await.

// Statuts valides et transitions
const VALID_TRANSITIONS = {
  'NOUVEAU': ['ASSIGNE'],
  'ASSIGNE': ['EN_COURS'],
  'EN_COURS': ['RESOLU'],
  'RESOLU': ['FERME'],
  'FERME': []
};

// Helper to log ticket activity (async version)
const logActivity = async (ticketId, userId, action, oldValue = null, newValue = null, description = null) => {
  const sql = `
    INSERT INTO ticket_activities (ticket_id, utilisateur_id, action, ancienne_valeur, nouvelle_valeur, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  await db.query(sql, [ticketId, userId, action, oldValue, newValue, description]);
};

const validateStatusTransition = (currentStatus, newStatus) => {
  return VALID_TRANSITIONS[currentStatus]?.includes(newStatus) || false;
};




// Create a new ticket (async/await version)
exports.createTicket = async (req, res) => {
  const { titre, description, categorie_id, priorite = 'Moyenne', type_panne } = req.body;

  if (!titre || !description || !categorie_id) {
    return res.status(400).json({ error: 'Titre, description et catégorie sont obligatoires' });
  }

  // Calculate SLA deadline based on priority
  const slaHours = { 'Haute': 4, 'haute': 4, 'HAUTE': 4, 'Moyenne': 8, 'moyenne': 8, 'MOYENNE': 8, 'Basse': 24, 'basse': 24, 'BASSE': 24 };
  const hours = slaHours[priorite] || 8;
  const slaDeadline = new Date(Date.now() + hours * 3600 * 1000);
  const slaFormatted = slaDeadline.toISOString().slice(0, 19).replace('T', ' ');

  const sql = `
    INSERT INTO tickets (titre, description, categorie_id, type_panne, priorite, statut, utilisateur_id, date_echeance_sla, est_sla_depasse)
    VALUES (?, ?, ?, ?, ?, 'NOUVEAU', ?, ?, FALSE)
  `;

  try {
    const [result] = await db.query(sql, [titre, description, categorie_id, type_panne || null, priorite, req.userId, slaFormatted]);
    const ticketId = result.insertId;
    await logActivity(ticketId, req.userId, 'CREATION', null, 'NOUVEAU', 'Ticket créé');
    // Auto-assignation intelligente : technicien avec la bonne spécialité
    const [techs] = await db.query(
      `SELECT id, prenom, nom, email FROM employes 
       WHERE role = 'technicien' AND specialite_id = ? 
       ORDER BY (SELECT COUNT(*) FROM tickets WHERE technicien_id = employes.id AND statut IN ('ASSIGNE', 'EN_COURS')) ASC 
       LIMIT 1`, 
      [categorie_id]
    );
    if (techs && techs.length > 0) {
      const tech = techs[0];
      await db.query('UPDATE tickets SET technicien_id = ?, statut = ? WHERE id = ?', [tech.id, 'ASSIGNE', ticketId]);
    }
    const [tickets] = await db.query('SELECT * FROM tickets WHERE id = ?', [ticketId]);
    if (techs && techs.length > 0 && tickets && tickets.length > 0) {
      tickets[0].autoAssignedTechnicianName = `${techs[0].prenom} ${techs[0].nom}`;
    }
    if (!tickets || tickets.length === 0) {
      return res.status(201).json({ id: ticketId, titre, description, categorie_id, type_panne, priorite, date_echeance_sla: slaFormatted });
    }
    res.status(201).json(tickets[0]);
  } catch (err) {
    console.error('Database error:', err);
    return res.status(500).json({ error: `Erreur base de données: ${err.message}` });
  }
};

// Get all tickets with filters (async/await version)
exports.getTickets = async (req, res) => {
  const { statut, categorie_id, priorite, technicien_id, search, sortBy = 'date_creation', sortOrder = 'DESC' } = req.query;

  let sql = `
    SELECT t.*, c.nom as categorie_nom,
           u1.prenom as creatorPrenom, u1.nom as creatorNom, u1.email as creatorEmail,
           u2.prenom as assigneePrenom, u2.nom as assigneeNom, u2.email as assigneeEmail
    FROM tickets t
    LEFT JOIN categories c ON t.categorie_id = c.id
    LEFT JOIN employes u1 ON t.utilisateur_id = u1.id
    LEFT JOIN employes u2 ON t.technicien_id = u2.id
    WHERE 1=1
  `;
  const params = [];

  if (statut) {
    sql += ' AND t.statut = ?';
    params.push(statut);
  }
  if (categorie_id) {
    sql += ' AND t.categorie_id = ?';
    params.push(categorie_id);
  }
  if (priorite) {
    sql += ' AND t.priorite = ?';
    params.push(priorite);
  }
  if (technicien_id) {
    sql += ' AND t.technicien_id = ?';
    params.push(technicien_id);
  }
  if (search) {
    sql += ' AND (t.titre LIKE ? OR t.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  const allowedSorts = ['date_creation', 'date_modification', 'priorite', 'statut'];
  const safeSortBy = allowedSorts.includes(sortBy) ? sortBy : 'date_creation';
  const safeSortOrder = sortOrder === 'ASC' ? 'ASC' : 'DESC';
  sql += ` ORDER BY t.${safeSortBy} ${safeSortOrder}`;

  try {
    const [tickets] = await db.query(sql, params);
    res.json(tickets);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Get a specific ticket with details (async/await version)
exports.getTicketById = async (req, res) => {
  const ticketSql = `
    SELECT t.*, c.nom as categorie_nom,
           u1.prenom as creatorPrenom, u1.nom as creatorNom, u1.email as creatorEmail,
           u2.prenom as assigneePrenom, u2.nom as assigneeNom, u2.email as assigneeEmail
    FROM tickets t
    LEFT JOIN categories c ON t.categorie_id = c.id
    LEFT JOIN employes u1 ON t.utilisateur_id = u1.id
    LEFT JOIN employes u2 ON t.technicien_id = u2.id
    WHERE t.id = ?
  `;

  try {
    const [tickets] = await db.query(ticketSql, [req.params.id]);
    if (!tickets || tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    // Activités
    const activitiesSql = `
      SELECT a.*,
             u.prenom as acteurPrenom, u.nom as acteurNom, u.email as acteurEmail
      FROM ticket_activities a
      LEFT JOIN employes u ON a.utilisateur_id = u.id
      WHERE a.ticket_id = ?
      ORDER BY a.date_creation DESC
    `;
    const [activities] = await db.query(activitiesSql, [req.params.id]);
    res.json({ ticket, activities });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Update ticket status (async/await version)
exports.updateTicketStatus = async (req, res) => {
  const { status, resolutionNotes } = req.body;

  const selectSql = 'SELECT * FROM tickets WHERE id = ?';
  try {
    const [tickets] = await db.query(selectSql, [req.params.id]);
    if (!tickets || tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    if (!validateStatusTransition(ticket.statut, status)) {
      return res.status(400).json({ error: `Transition invalide de ${ticket.statut} vers ${status}` });
    }
    if (status === 'RESOLU' && (!resolutionNotes || resolutionNotes.trim() === '')) {
      return res.status(400).json({ error: 'Les notes de résolution sont obligatoires pour le statut RESOLU' });
    }
    const oldStatus = ticket.statut;
    // Vérifier si le SLA est dépassé au moment de la mise à jour
    const slaBreached = ticket.date_echeance_sla && new Date() > new Date(ticket.date_echeance_sla)
      && !['RESOLU', 'FERME'].includes(ticket.statut);
    let updateSql = 'UPDATE tickets SET statut = ?, date_modification = NOW()';
    const params = [status];
    if (status === 'RESOLU') {
      updateSql += ', date_resolution = NOW()';
    }
    if (slaBreached) {
      updateSql += ', est_sla_depasse = TRUE';
    }
    updateSql += ' WHERE id = ?';
    params.push(req.params.id);
    await db.query(updateSql, params);
    await logActivity(req.params.id, req.userId, 'CHANGEMENT_STATUT', oldStatus, status,
      `Statut changé de ${oldStatus} à ${status}`);
    // Email de résolution
    if (status === 'RESOLU') {
      const [creators] = await db.query('SELECT prenom, nom, email FROM employes WHERE id = ?', [ticket.utilisateur_id]);
      if (creators && creators.length > 0) {
        const [techs] = await db.query('SELECT prenom, nom FROM employes WHERE id = ?', [ticket.technicien_id]);
        const techName = (techs && techs.length > 0) ? `${techs[0].prenom} ${techs[0].nom}` : 'L\'équipe technique';
        sendResolutionEmail({
          id: req.params.id,
          title: ticket.titre,
          resolution: resolutionNotes,
          resolutionBy: techName
        }, creators[0].email);
      }
    }
    res.json({ message: 'Statut mis à jour avec succès' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Assign ticket to technician (async/await version)
exports.assignTicket = async (req, res) => {
  const { assignedTo } = req.body;

  const ticketSql = 'SELECT * FROM tickets WHERE id = ?';
  try {
    const [tickets] = await db.query(ticketSql, [req.params.id]);
    if (!tickets || tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    const [technicians] = await db.query('SELECT * FROM employes WHERE id = ? AND role = ?', [assignedTo, 'technicien']);
    if (!technicians || technicians.length === 0) return res.status(400).json({ error: 'Technicien invalide' });
    const technician = technicians[0];
    const oldAssignee = ticket.technicien_id;
    const [creators] = await db.query('SELECT prenom, nom FROM employes WHERE id = ?', [ticket.utilisateur_id]);
    const creatorName = (creators && creators.length > 0) ? `${creators[0].prenom} ${creators[0].nom}` : 'Un employé';
    await db.query('UPDATE tickets SET technicien_id = ?, statut = ?, date_modification = NOW() WHERE id = ?', [assignedTo, 'ASSIGNE', req.params.id]);
    await logActivity(req.params.id, req.userId, 'ASSIGNE', oldAssignee, assignedTo,
      `Assigné à ${technician.prenom} ${technician.nom}`);
    sendAssignmentEmail({
      id: req.params.id,
      title: ticket.titre,
      category: ticket.categorie_id,
      priority: ticket.priorite,
      description: ticket.description,
      createdByName: creatorName
    }, technician.email, `${technician.prenom} ${technician.nom}`);
    res.json({ message: 'Ticket assigné avec succès', statut: 'ASSIGNE' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Escalate a critical ticket (async/await version)
exports.escalateTicket = async (req, res) => {
  const { reason } = req.body;

  const ticketSql = 'SELECT * FROM tickets WHERE id = ?';
  try {
    const [tickets] = await db.query(ticketSql, [req.params.id]);
    if (!tickets || tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    if (ticket.priorite !== 'Critique') {
      return res.status(400).json({ error: 'Seuls les tickets Critique peuvent être escaladés' });
    }
    await db.query('UPDATE tickets SET est_escalade = 1, raison_escalade = ?, date_escalade = NOW(), date_modification = NOW() WHERE id = ?', [reason, req.params.id]);
    await logActivity(req.params.id, req.userId, 'ESCALADE', null, reason,
      `Ticket escaladé: ${reason}`);
    if (ticket.technicien_id) {
      const [techs] = await db.query('SELECT prenom, nom, email FROM employes WHERE id = ?', [ticket.technicien_id]);
      if (techs && techs.length > 0) {
        const tech = techs[0];
        sendEscalationEmail({
          id: req.params.id,
          title: ticket.titre,
          category: ticket.categorie_id,
          priority: ticket.priorite,
          description: ticket.description,
          escalationReason: reason
        }, tech.email, `${tech.prenom} ${tech.nom}`);
      }
    }
    res.json({ message: 'Ticket escaladé avec succès' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Get tickets created by the user (async/await version)
exports.getMyTickets = async (req, res) => {
  const sql = `
    SELECT t.*, c.nom as categorie_nom,
           u.prenom as assigneePrenom, u.nom as assigneeNom
    FROM tickets t
    LEFT JOIN categories c ON t.categorie_id = c.id
    LEFT JOIN employes u ON t.technicien_id = u.id
    WHERE t.utilisateur_id = ?
    ORDER BY t.date_creation DESC
  `;

  try {
    const [tickets] = await db.query(sql, [req.userId]);
    res.json(tickets);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Get dashboard statistics (async/await version)
exports.getDashboardStats = async (req, res) => {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const assignedSql = "SELECT COUNT(*) as count FROM tickets WHERE technicien_id = ? AND statut = 'ASSIGNE'";
  const inProgressSql = "SELECT COUNT(*) as count FROM tickets WHERE technicien_id = ? AND statut = 'EN_COURS'";
  const resolvedSql = "SELECT COUNT(*) as count FROM tickets WHERE technicien_id = ? AND statut = 'RESOLU'";

  try {
    const [assignedResult] = await db.query(assignedSql, [req.userId]);
    const [inProgressResult] = await db.query(inProgressSql, [req.userId]);
    const [resolvedResult] = await db.query(resolvedSql, [req.userId]);
    // Tickets critiques ouverts
    const criticalSql = `
      SELECT COUNT(*) as count FROM tickets
      WHERE technicien_id = ? AND statut NOT IN ('RESOLU', 'FERME') AND priorite = 'Critique'
    `;
    const [criticalResult] = await db.query(criticalSql, [req.userId]);
    // Temps moyen de résolution
    const resolutionSql = `
      SELECT date_creation, date_resolution FROM tickets
      WHERE technicien_id = ? AND statut = 'RESOLU' AND date_resolution >= ?
    `;
    const [resolvedTickets] = await db.query(resolutionSql, [req.userId, sevenDaysAgo]);
    let avgResolutionTime = 0;
    if (resolvedTickets.length > 0) {
      const totalTime = resolvedTickets.reduce((sum, ticket) => {
        return sum + (new Date(ticket.date_resolution) - new Date(ticket.date_creation));
      }, 0);
      avgResolutionTime = totalTime / resolvedTickets.length / (1000 * 60 * 60);
    }
    res.json({
      assigned: assignedResult[0].count,
      inProgress: inProgressResult[0].count,
      resolved: resolvedResult[0].count,
      criticalOpen: criticalResult[0].count,
      avgResolutionTime: Math.round(avgResolutionTime * 100) / 100
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Supprimer un ticket
// Delete a ticket (async/await version)
exports.deleteTicket = async (req, res) => {
  const ticketId = req.params.id;
  const userId = req.userId;
  const userRole = req.userRole;

  try {
    const [tickets] = await db.query('SELECT * FROM tickets WHERE id = ?', [ticketId]);
    if (!tickets || tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Seuls les administrateurs peuvent supprimer des tickets.' });
    }
    await db.query('DELETE FROM tickets WHERE id = ?', [ticketId]);
    res.json({ message: 'Ticket supprimé avec succès' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
