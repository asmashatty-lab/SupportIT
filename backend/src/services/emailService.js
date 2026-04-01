const nodemailer = require('nodemailer');

// Configure email transporter — Gmail SMTP
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

/**
 * ASSIGNMENT EMAIL
 * Sent to technician when ticket is assigned (auto or manual)
 * Notifies about new ticket and provides full details
 */
const sendAssignmentEmail = async (ticketData, technicianEmail, technicianName) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: technicianEmail,
    subject: `🎫 Ticket Assigné: ${ticketData.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Ticket Assigné à Vous</h2>
        <p>Bonjour ${technicianName || 'Technicien'},</p>
        <p>Un nouveau ticket IT vous a été assigné automatiquement.</p>
        
        <div style="background: #f3f4f6; padding: 15px; border-left: 4px solid #2563eb; margin: 20px 0;">
          <p><strong>Titre:</strong> ${ticketData.title}</p>
          <p><strong>ID Ticket:</strong> #${ticketData.id || ''}</p>
          <p><strong>Catégorie:</strong> ${ticketData.category}</p>
          <p><strong>Priorité:</strong> <span style="color: ${getPriorityColor(ticketData.priority)}; font-weight: bold;">${ticketData.priority}</span></p>
          <p><strong>Créé par:</strong> ${ticketData.createdByName || 'Un employé'}</p>
          <p><strong>Description:</strong></p>
          <p style="white-space: pre-wrap;">${ticketData.description}</p>
        </div>
        
        <p>Veuillez vous connecter à la plateforme pour voir plus de détails et commencer le traitement.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">Support IT - Service Automatisé</p>
      </div>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✓ Email assignation envoyé à ${technicianEmail}`);
  } catch (error) {
    console.error('Erreur envoi email assignation:', error);
  }
};

/**
 * RESOLUTION EMAIL
 * Sent to employee when their ticket is resolved
 * Confirms the ticket has been fixed by technical team
 */
const sendResolutionEmail = async (ticketData, employeeEmail) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: employeeEmail,
    subject: `✅ Ticket Résolu: ${ticketData.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #16a34a;">Votre Ticket a été Résolu</h2>
        <p>Bonjour,</p>
        <p>Votre ticket IT a été résolu par notre équipe technique.</p>
        
        <div style="background: #f3f4f6; padding: 15px; border-left: 4px solid #16a34a; margin: 20px 0;">
          <p><strong>Titre:</strong> ${ticketData.title}</p>
          <p><strong>ID Ticket:</strong> #${ticketData.id || ''}</p>
          <p><strong>Traité par:</strong> ${ticketData.resolutionBy || 'L\'équipe technique'}</p>
          <p><strong>Résolution:</strong></p>
          <p style="white-space: pre-wrap;">${ticketData.resolution || 'Voir les détails sur la plateforme'}</p>
        </div>
        
        <p>Merci d'avoir contacté notre équipe support. Nous restons à votre disposition pour toute autre demande.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">Support IT - Service Automatisé</p>
      </div>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✓ Email résolution envoyé à ${employeeEmail}`);
  } catch (error) {
    console.error('Erreur envoi email résolution:', error);
  }
};

/**
 * ESCALATION EMAIL
 * Sent to technician when CRITICAL ticket is escalated
 * Urgently notifies about priority issue requiring immediate attention
 */
const sendEscalationEmail = async (ticketData, technicianEmail, technicianName) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: technicianEmail,
    subject: `⚠️ Ticket Escaladé: ${ticketData.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">🔴 Ticket Escaladé - Action Urgente</h2>
        <p>Bonjour ${technicianName || 'Technicien'},</p>
        <p>Un ticket de priorité critique a été escaladé et nécessite votre attention immédiate.</p>
        
        <div style="background: #fef2f2; padding: 15px; border-left: 4px solid #dc2626; margin: 20px 0;">
          <p><strong>Titre:</strong> ${ticketData.title}</p>
          <p><strong>ID Ticket:</strong> #${ticketData.id || ''}</p>
          <p><strong>Priorité:</strong> <span style="color: #dc2626; font-weight: bold;">🔴 CRITIQUE</span></p>
          <p><strong>Raison de l'escalade:</strong> ${ticketData.escalationReason || 'Non spécifiée'}</p>
          <p><strong>Description:</strong></p>
          <p style="white-space: pre-wrap;">${ticketData.description}</p>
        </div>
        
        <p style="font-weight: bold; color: #dc2626;">⏰ ACTION REQUISE: Veuillez traiter ce ticket en priorité.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">Support IT - Service Automatisé</p>
      </div>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✓ Email escalade envoyé à ${technicianEmail}`);
  } catch (error) {
    console.error('Erreur envoi email escalade:', error);
  }
};

/**
 * HELPER FUNCTION: Get color code based on priority level
 * Used for styling priority text in emails
 * Returns hex color codes for different priority levels
 */
const getPriorityColor = (priority) => {
  const colors = {
    'Critique': '#dc2626',  // Rouge
    'Haute': '#ea580c',     // Orange  
    'Moyenne': '#f59e0b',   // Jaune
    'Basse': '#10b981'      // Vert
  };
  return colors[priority] || '#6b7280';
};

module.exports = {
  sendAssignmentEmail,
  sendResolutionEmail,
  sendEscalationEmail
};
