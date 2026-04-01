const express = require('express');
const router = express.Router();
const technicianController = require('../controllers/technicianController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.use(authMiddleware);
router.use(roleMiddleware(['technicien']));

// GET /api/technician/assigned - Get tickets assigned to the technician
router.get('/assigned', technicianController.getAssignedTickets);

// PUT /api/technician/:ticketId/status - Update ticket status
router.put('/:ticketId/status', technicianController.updateTicketStatus);

// PUT /api/technician/:ticketId/reassign - Reassign ticket to another technician
router.put('/:ticketId/reassign', technicianController.reassignTicket);

// POST /api/technician/:ticketId/escalate - Escalate a critical ticket
router.post('/:ticketId/escalate', technicianController.escalateTicket);

// GET /api/technician/dashboard/stats - Get dashboard statistics
router.get('/dashboard/stats', technicianController.getDashboardStats);

// POST /api/technician/:ticketId/assign
router.post('/:ticketId/assign', technicianController.assignTicket);

module.exports = router;
