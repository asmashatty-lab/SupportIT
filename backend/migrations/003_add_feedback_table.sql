-- =============================================
-- Migration 003 : Table des feedbacks clients
-- =============================================

CREATE TABLE IF NOT EXISTS feedbacks (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    ticket_id        INT NOT NULL,
    utilisateur_id   INT NOT NULL,
    technicien_id    INT NULL,
    note             TINYINT NOT NULL CHECK (note BETWEEN 1 AND 5),
    commentaire      TEXT NULL,
    categorie_id     INT NULL,
    date_creation    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id)      REFERENCES tickets(id)   ON DELETE CASCADE,
    FOREIGN KEY (utilisateur_id) REFERENCES employes(id)  ON DELETE CASCADE,
    FOREIGN KEY (technicien_id)  REFERENCES employes(id)  ON DELETE SET NULL,
    FOREIGN KEY (categorie_id)   REFERENCES categories(id) ON DELETE SET NULL,
    UNIQUE KEY uq_feedback_ticket (ticket_id)   -- one feedback per ticket
);
