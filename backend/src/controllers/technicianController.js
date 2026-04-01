const db = require('../../config/database');
const { sendAssignmentEmail, sendResolutionEmail, sendEscalationEmail } = require('../services/emailService');

const logActivity = async (ticketId, userId, action, oldValue = null, newValue = null, description = null) => {
  const sql = `
    INSERT INTO ticket_activities (ticket_id, utilisateur_id, action, ancienne_valeur, nouvelle_valeur, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  await db.query(sql, [ticketId, userId, action, oldValue, newValue, description]);
};

// Transitions de statut valides pour les techniciens
const VALID_TECHNICIAN_TRANSITIONS = {
  'ASSIGNE': ['EN_COURS'],
  'EN_COURS': ['RESOLU'],
};

const validateTechnicianStatusTransition = (currentStatus, newStatus) => {
  return VALID_TECHNICIAN_TRANSITIONS[currentStatus]?.includes(newStatus) || false;
};

exports.assignTicket = async (req, res) => {
  const { technicianId } = req.body;
  const { ticketId } = req.params;

  const ticketSql = 'SELECT * FROM tickets WHERE id = ?';
  try {
    const [tickets] = await db.query(ticketSql, [ticketId]);
    if (tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    const techSql = 'SELECT * FROM employes WHERE id = ? AND role = ?';
    const [technicians] = await db.query(techSql, [technicianId, 'technicien']);
    if (technicians.length === 0) return res.status(400).json({ error: 'Technicien invalide' });
    const technician = technicians[0];
    const oldAssignee = ticket.technicien_id;
    const updateSql = 'UPDATE tickets SET technicien_id = ?, statut = ?, date_modification = NOW() WHERE id = ?';
    await db.query(updateSql, [technicianId, 'ASSIGNE', ticketId]);
    await logActivity(ticketId, req.userId, 'ASSIGNE', oldAssignee, technicianId,
      `Assigné à ${technician.prenom} ${technician.nom}`);
    await logActivity(ticketId, req.userId, 'CHANGEMENT_STATUT', ticket.statut, 'ASSIGNE',
      'Statut changé en ASSIGNE suite à l\'assignation');
    // Récupérer le nom de la catégorie pour l'email
    const catSql = 'SELECT nom FROM categories WHERE id = ?';
    const [cats] = await db.query(catSql, [ticket.categorie_id]);
    const categoryName = (cats.length > 0) ? cats[0].nom : 'Non définie';
    sendAssignmentEmail({
      title: ticket.titre,
      id: ticket.id,
      category: categoryName,
      priority: ticket.priorite,
      description: ticket.description,
      createdByName: ''
    }, technician.email, `${technician.prenom} ${technician.nom}`);
    res.json({ message: 'Ticket assigné avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAssignedTickets = async (req, res) => {
  const { statut, priorite, categorie_id, search, sortBy = 'date_creation', sortOrder = 'DESC' } = req.query;

  let sql = `
    SELECT t.*, c.nom as categorie_nom,
           u.prenom as creatorPrenom, u.nom as creatorNom, u.email as creatorEmail
    FROM tickets t
    LEFT JOIN categories c ON t.categorie_id = c.id
    LEFT JOIN employes u ON t.utilisateur_id = u.id
    WHERE t.technicien_id = ?
  `;
  const params = [req.userId];

  if (statut) {
    sql += ' AND t.statut = ?';
    params.push(statut);
  }
  if (priorite) {
    sql += ' AND t.priorite = ?';
    params.push(priorite);
  }
  if (categorie_id) {
    sql += ' AND t.categorie_id = ?';
    params.push(categorie_id);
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
    res.status(500).json({ error: err.message });
  }
};

exports.updateTicketStatus = async (req, res) => {
  const { status, resolutionNotes } = req.body;
  const { ticketId } = req.params;

  console.log('[updateTicketStatus] ticketId:', ticketId, 'newStatus:', status, 'resolutionNotes:', resolutionNotes ? 'provided' : 'empty');

  const ticketSql = 'SELECT * FROM tickets WHERE id = ?';
  try {
    const [tickets] = await db.query(ticketSql, [ticketId]);
    if (tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    if (Number(ticket.technicien_id) !== Number(req.userId)) {
      return res.status(403).json({ error: 'Vous n\'êtes pas assigné à ce ticket' });
    }
    if (!validateTechnicianStatusTransition(ticket.statut, status)) {
      return res.status(400).json({ error: `Transition invalide de ${ticket.statut} vers ${status}` });
    }
    if (status === 'RESOLU' && (!resolutionNotes || resolutionNotes.trim() === '')) {
      return res.status(400).json({ error: 'Les notes de résolution sont obligatoires pour le statut RESOLU' });
    }
    const oldStatus = ticket.statut;
    let updateSql = 'UPDATE tickets SET statut = ?, date_modification = NOW()';
    const params = [status];
    if (status === 'RESOLU') {
      updateSql += ', date_resolution = NOW()';
    }
    updateSql += ' WHERE id = ?';
    params.push(ticketId);
    await db.query(updateSql, params);
    await logActivity(ticketId, req.userId, 'CHANGEMENT_STATUT', oldStatus, status,
      `Statut changé de ${oldStatus} à ${status}`);
    // Envoyer email de résolution à l'employé qui a créé le ticket
    if (status === 'RESOLU') {
      const employeeSql = 'SELECT e.email, e.prenom, e.nom FROM employes e WHERE e.id = ?';
      const [employees] = await db.query(employeeSql, [ticket.utilisateur_id]);
      if (employees.length > 0) {
        const techSql = 'SELECT prenom, nom FROM employes WHERE id = ?';
        const [techs] = await db.query(techSql, [req.userId]);
        const techName = (techs.length > 0) ? `${techs[0].prenom} ${techs[0].nom}` : 'L\'équipe technique';
        sendResolutionEmail({
          title: ticket.titre,
          id: ticket.id,
          resolution: resolutionNotes,
          resolutionBy: techName
        }, employees[0].email);
      }
    }
    res.json({ message: 'Statut mis à jour avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.reassignTicket = async (req, res) => {
  const { newTechnicianId } = req.body;
  const { ticketId } = req.params;

  const ticketSql = 'SELECT * FROM tickets WHERE id = ?';
  try {
    const [tickets] = await db.query(ticketSql, [ticketId]);
    if (tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    if (ticket.technicien_id !== req.userId) {
      return res.status(403).json({ error: 'Vous n\'êtes pas assigné à ce ticket' });
    }
    const techSql = 'SELECT * FROM employes WHERE id = ? AND role = ?';
    const [technicians] = await db.query(techSql, [newTechnicianId, 'technicien']);
    if (technicians.length === 0) return res.status(400).json({ error: 'Technicien invalide' });
    const newTechnician = technicians[0];
    const oldAssignee = ticket.technicien_id;
    const updateSql = 'UPDATE tickets SET technicien_id = ?, date_modification = NOW() WHERE id = ?';
    await db.query(updateSql, [newTechnicianId, ticketId]);
    await logActivity(ticketId, req.userId, 'REASSIGNE', oldAssignee, newTechnicianId,
      `Réassigné à ${newTechnician.prenom} ${newTechnician.nom}`);
    res.json({ message: 'Ticket réassigné avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.escalateTicket = async (req, res) => {
  const { reason } = req.body;
  const { ticketId } = req.params;

  const ticketSql = 'SELECT * FROM tickets WHERE id = ?';
  try {
    const [tickets] = await db.query(ticketSql, [ticketId]);
    if (tickets.length === 0) return res.status(404).json({ error: 'Ticket non trouvé' });
    const ticket = tickets[0];
    if (ticket.technicien_id !== req.userId) {
      return res.status(403).json({ error: 'Vous n\'êtes pas assigné à ce ticket' });
    }
    if (ticket.priorite !== 'Critique') {
      return res.status(400).json({ error: 'Seuls les tickets Critique peuvent être escaladés' });
    }
    const updateSql = `UPDATE tickets 
      SET est_escalade = 1, raison_escalade = ?, date_escalade = NOW(), date_modification = NOW(), technicien_id = NULL, statut = 'NOUVEAU' 
      WHERE id = ?`;
    await db.query(updateSql, [reason, ticketId]);
    await logActivity(ticketId, req.userId, 'ESCALADE', null, reason,
      `Ticket escaladé: ${reason}`);
    // Envoyer email d'escalade à l'admin
    const adminSql = "SELECT email, prenom, nom FROM employes WHERE role = 'admin' LIMIT 1";
    const [admins] = await db.query(adminSql);
    if (admins.length > 0) {
      sendEscalationEmail({
        title: ticket.titre,
        id: ticket.id,
        description: ticket.description,
        escalationReason: reason
      }, admins[0].email, `${admins[0].prenom} ${admins[0].nom}`);
    }
    res.json({ message: 'Ticket escaladé avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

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
    const criticalSql = `
      SELECT COUNT(*) as count FROM tickets
      WHERE technicien_id = ? AND statut NOT IN ('RESOLU', 'FERME') AND priorite = 'Critique'
    `;
    const [criticalResult] = await db.query(criticalSql, [req.userId]);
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
    res.status(500).json({ error: err.message });
  }
};
