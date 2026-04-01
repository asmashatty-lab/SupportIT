const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();


const app = express();


app.use(cors({
  origin: "http://localhost:4200",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

app.use(express.json());

// Servir les photos de profil
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authRoutes     = require("./src/routes/auth.routes");
const adminRoutes    = require("./src/routes/admin.routes");
const technicianRoutes = require("./src/routes/technician.routes");
const ticketRoutes   = require("./src/routes/ticket.routes");
const feedbackRoutes = require("./src/routes/feedback.routes");

app.use("/api/auth",       authRoutes);
app.use("/api/admin",      adminRoutes);
app.use("/api/technician", technicianRoutes);
app.use("/api/ticket",     ticketRoutes);
app.use("/api/feedback",   feedbackRoutes);

app.get("/", (req, res) => res.send("API OK"));

// Public stats — no auth required
const db = require("./config/database");
app.get("/api/public/stats", async (req, res) => {
  const queries = {
    total:      "SELECT COUNT(*) as v FROM tickets",
    resolved:   "SELECT COUNT(*) as v FROM tickets WHERE statut IN ('RESOLU','FERME')",
    avgHours:   "SELECT COALESCE(AVG(TIMESTAMPDIFF(HOUR, date_creation, date_modification)), 0) as v FROM tickets WHERE statut IN ('RESOLU','FERME')",
    technicians:"SELECT COUNT(*) as v FROM employes WHERE role = 'technicien'"
  };
  const result = {};
  try {
    for (const key of Object.keys(queries)) {
      const [rows] = await db.query(queries[key]);
      result[key] = rows[0]?.v || 0;
    }
    const total = result.total || 1;
    result.resolutionRate = total > 0 ? Math.round(result.resolved * 100 / total) : 0;
    result.avgResponseTime = Math.round(result.avgHours * 10) / 10;
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log("Server running on port", port));