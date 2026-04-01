const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController');
const { authMiddleware } = require('../middleware/auth');

// All ticket routes require authentication
router.use(authMiddleware);

// POST /api/ticket - Create a new ticket
router.post('/', ticketController.createTicket);

// GET /api/ticket - Get all tickets with filters
router.get('/', ticketController.getTickets);

// GET /api/ticket/my-tickets - Get tickets created by the user
router.get('/my-tickets', ticketController.getMyTickets);

// GET /api/ticket/dashboard/stats - Get dashboard statistics
router.get('/dashboard/stats', ticketController.getDashboardStats);

// GET /api/ticket/:id - Get a specific ticket with details
router.get('/:id', ticketController.getTicketById);

// PUT /api/ticket/:id/status - Update ticket status
router.put('/:id/status', ticketController.updateTicketStatus);

// PUT /api/ticket/:id/assign - Assign ticket to technician
router.put('/:id/assign', ticketController.assignTicket);

// POST /api/ticket/:id/escalate - Escalate a critical ticket
router.post('/:id/escalate', ticketController.escalateTicket);

// DELETE /api/ticket/:id - Delete a ticket
router.delete('/:id', ticketController.deleteTicket);

router.put('/:id', ticketController.updateTicket);
module.exports = router;
