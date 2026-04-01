SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS commentaires;
DROP TABLE IF EXISTS ticket_activities;
DROP TABLE IF EXISTS logs;
DROP TABLE IF EXISTS ticketSit;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS employes;
DROP TABLE IF EXISTS categories;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

INSERT INTO categories (nom, description) VALUES 
('Support Microsoft', 'Problèmes liés à Office 365, Teams, SharePoint...'),
('Accès', 'Problèmes de mots de passe, comptes bloqués...'),
('Réseau', 'Problèmes de connexion internet, VPN, Wi-Fi...'),
('Logiciel', 'Problèmes avec les applications métiers et logiciels...'),
('Matériel', 'Problèmes imprimantes, ordinateurs, périphériques...'),
('Autre', 'Autres demandes non classifiées');

CREATE TABLE employes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    role ENUM('employe', 'technicien', 'admin') NOT NULL DEFAULT 'employe',
    departement_id INT,
    telephone VARCHAR(20),
    compte_actif BOOLEAN DEFAULT TRUE,
    photo_profil VARCHAR(255) NULL,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_modification DATETIME NULL,
    modifie_par INT NULL,
    derniere_connexion TIMESTAMP NULL,
    FOREIGN KEY (departement_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    categorie_id INT NOT NULL,
    priorite ENUM('Basse', 'Moyenne', 'Haute', 'Critique') DEFAULT 'Moyenne',
    statut ENUM('NOUVEAU', 'ASSIGNE', 'EN_COURS', 'RESOLU', 'FERME') DEFAULT 'NOUVEAU',
    type_panne VARCHAR(255),
    est_escalade BOOLEAN DEFAULT FALSE,
    raison_escalade TEXT,
    date_escalade TIMESTAMP NULL,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_modification TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    date_resolution TIMESTAMP NULL,
    date_echeance_sla DATETIME NULL,
    est_sla_depasse BOOLEAN NOT NULL DEFAULT FALSE,
    utilisateur_id INT,
    technicien_id INT NULL,
    FOREIGN KEY (utilisateur_id) REFERENCES employes(id) ON DELETE SET NULL,
    FOREIGN KEY (technicien_id) REFERENCES employes(id) ON DELETE SET NULL,
    FOREIGN KEY (categorie_id) REFERENCES categories(id)
);

CREATE TABLE ticket_activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_id INT NOT NULL,
    utilisateur_id INT,
    action VARCHAR(50) NOT NULL,
    ancienne_valeur TEXT,
    nouvelle_valeur TEXT,
    description TEXT,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (utilisateur_id) REFERENCES employes(id) ON DELETE SET NULL
);

CREATE TABLE commentaires (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_id INT NOT NULL,
    utilisateur_id INT,
    contenu TEXT NOT NULL,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (utilisateur_id) REFERENCES employes(id) ON DELETE SET NULL
);

CREATE TABLE logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utilisateur_id) REFERENCES employes(id) ON DELETE SET NULL
);

-- ============================================================
-- DONNÉES DE TEST
-- Mot de passe par défaut : Admin1234! (hash bcrypt)
-- Domaines autorisés : @alight.eu / @615v2s.onmicrosoft.com
-- ============================================================

INSERT INTO employes (nom, prenom, email, mot_de_passe, role, departement_id, telephone, compte_actif) VALUES
-- Admin
('Ben Ali', 'Asma', 'asma@615v2s.onmicrosoft.com', '$2b$10$0yHghUO2IavSCFqiIuDchuxCusiS8wiytc1RGF5ddsMui5vCE2.ju', 'admin', NULL, '+21671000000', TRUE),

-- Techniciens (chacun spécialisé dans une catégorie)
('Trabelsi', 'Yassine', 'yassine.trabelsi@alight.eu', '$2b$10$0yHghUO2IavSCFqiIuDchuxCusiS8wiytc1RGF5ddsMui5vCE2.ju', 'technicien', 1, '+21622111111', TRUE),  -- Support Microsoft
('Bouazizi', 'Nour', 'nour.bouazizi@alight.eu', '$2b$10$0yHghUO2IavSCFqiIuDchuxCusiS8wiytc1RGF5ddsMui5vCE2.ju', 'technicien', 3, '+21622222222', TRUE),  -- Réseau
('Jebali', 'Khalil', 'khalil.jebali@alight.eu', '$2b$10$0yHghUO2IavSCFqiIuDchuxCusiS8wiytc1RGF5ddsMui5vCE2.ju', 'technicien', 5, '+21622333333', TRUE),  -- Matériel

-- Employés
('Mechri', 'Ines', 'ines.mechri@alight.eu', '$2b$10$0yHghUO2IavSCFqiIuDchuxCusiS8wiytc1RGF5ddsMui5vCE2.ju', 'employe', NULL, '+21622444444', TRUE),
('Hammami', 'Mohamed', 'mohamed.hammami@615v2s.onmicrosoft.com', '$2b$10$0yHghUO2IavSCFqiIuDchuxCusiS8wiytc1RGF5ddsMui5vCE2.ju', 'employe', NULL, '+21622555555', TRUE),
('Chaabane', 'Amira', 'amira.chaabane@alight.eu', '$2b$10$0yHghUO2IavSCFqiIuDchuxCusiS8wiytc1RGF5ddsMui5vCE2.ju', 'employe', NULL, '+21622666666', TRUE);

INSERT INTO tickets (titre, description, categorie_id, priorite, statut, type_panne, utilisateur_id, technicien_id) VALUES
('Teams ne démarre plus', 'Depuis ce matin, Microsoft Teams refuse de s''ouvrir. Message d''erreur : 0xc0000135.', 1, 'Haute', 'EN_COURS', 'Problème Teams', 5, 2),
('Pas accès au VPN depuis chez moi', 'Impossible de me connecter au VPN de l''entreprise. La connexion s''interrompt après 30 secondes.', 3, 'Moyenne', 'NOUVEAU', 'Problème VPN', 6, NULL),
('Imprimante du bureau 2ème étage en panne', 'L''imprimante HP LaserJet du bureau 204 affiche une erreur papier alors que le bac est plein.', 5, 'Basse', 'ASSIGNE', 'Panne imprimante', 7, 4),
('Mot de passe expiré, compte bloqué', 'Mon compte Windows est bloqué suite à l''expiration de mon mot de passe. Je ne peux plus travailler.', 2, 'Critique', 'RESOLU', 'Compte bloqué', 5, 2);

INSERT INTO commentaires (ticket_id, utilisateur_id, contenu) VALUES
(1, 2, 'J''ai pris en charge le ticket. Je vais réinstaller le client Teams sur votre poste cet après-midi.'),
(1, 5, 'Merci, je serai disponible à partir de 14h.'),
(4, 2, 'Compte débloqué et mot de passe réinitialisé. Merci de changer votre mot de passe dès la première connexion.'),
(4, 5, 'Parfait, tout fonctionne maintenant. Merci !');


