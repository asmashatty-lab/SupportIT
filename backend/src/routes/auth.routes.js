const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");
const db = require("../../config/database");
const { validateEmail } = require("../services/authService");
const { authMiddleware } = require("../middleware/auth");

// --- Multer : stockage des photos de profil ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads/photos')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `user_${req.userId}_${Date.now()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Fichier non autorise. Formats : jpg, png, gif, webp'));
  }
});

// POST http://localhost:3000/api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email et mot de passe obligatoires." });
  }

  const sql = `
    SELECT id, email, role, prenom, nom, mot_de_passe, compte_actif, photo_profil
    FROM employes
    WHERE email = ?
    LIMIT 1
  `;

  try {
    const [rows] = await db.query(sql, [email]);
    if (!rows || rows.length === 0) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    const user = rows[0];

    if (!user.compte_actif) {
      return res.status(403).json({ message: "Compte désactivé." });
    }

    // Compare with bcrypt hash
    const isMatch = await bcrypt.compare(password, user.mot_de_passe);
    if (!isMatch) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    // Update derniere_connexion
    await db.query('UPDATE employes SET derniere_connexion = NOW() WHERE id = ?', [user.id]);

    const jwtSecret = process.env.JWT_SECRET || 'secret_key_alight_mea_2024';
    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      jwtSecret,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        prenom: user.prenom,
        nom: user.nom,
        photo_profil: user.photo_profil,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur." });
  }
});

// POST http://localhost:3000/api/auth/register
router.post("/register", async (req, res) => {
  const { prenom, nom, email, password, telephone } = req.body;

  if (!prenom || !nom || !email || !password) {
    return res.status(400).json({ message: "Tous les champs sont obligatoires." });
  }

  // Validate email domain
  if (!validateEmail(email)) {
    return res.status(400).json({ message: "Domaine email non autorisé. Utilisez @alight.eu ou @615v2s.onmicrosoft.com" });
  }

  try {
    // Check if email already exists
    const [rows] = await db.query("SELECT id FROM employes WHERE email = ?", [email]);
    if (rows && rows.length > 0) {
      return res.status(409).json({ message: "Cet email est déjà utilisé." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const sql = `INSERT INTO employes (prenom, nom, email, mot_de_passe, role, telephone, compte_actif)
                 VALUES (?, ?, ?, ?, 'employe', ?, 1)`;
    const [result] = await db.query(sql, [prenom, nom, email, hashedPassword, telephone || null]);

    const jwtSecret = process.env.JWT_SECRET || 'secret_key_alight_mea_2024';
    const token = jwt.sign(
      { id: result.insertId, role: 'employe', email },
      jwtSecret,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    return res.status(201).json({
      token,
      user: {
        id: result.insertId,
        email,
        role: 'employe',
        prenom,
        nom,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
});

// --- POST /api/auth/upload-photo ---
router.post('/upload-photo', authMiddleware, upload.single('photo'), (req, res) => {
  (async () => {
    if (!req.file) {
      return res.status(400).json({ message: 'Aucun fichier envoye.' });
    }
    const photoPath = `/uploads/photos/${req.file.filename}`;
    try {
      await db.query('UPDATE employes SET photo_profil = ?, date_modification = NOW(), modifie_par = ? WHERE id = ?',
        [photoPath, req.userId, req.userId]);
      res.json({ photo_profil: photoPath, message: 'Photo mise a jour.' });
    } catch (err) {
      res.status(500).json({ message: 'Erreur serveur.' });
    }
  })();
});

// --- GET /api/auth/me ---
router.get('/me', authMiddleware, (req, res) => {
  (async () => {
    try {
      const [rows] = await db.query('SELECT id, prenom, nom, email, role, photo_profil FROM employes WHERE id = ?', [req.userId]);
      if (!rows || rows.length === 0) return res.status(404).json({ message: 'Utilisateur non trouve.' });
      res.json(rows[0]);
    } catch (err) {
      res.status(500).json({ message: 'Erreur serveur.' });
    }
  })();
});

module.exports = router;