-- Migration 006 : Ajout de la table departements (séparation département / catégorie)
-- Les catégories = types de tickets, les départements = unités organisationnelles des techniciens

SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS departements (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nom         VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

INSERT INTO departements (nom, description) VALUES
('Support Microsoft', 'Office 365, Teams, SharePoint, Exchange...'),
('Accès & Sécurité',  'Comptes, mots de passe, droits d''accès...'),
('Réseau',            'Internet, VPN, Wi-Fi, infrastructure réseau...'),
('Logiciel',          'Applications métiers, installations, licences...'),
('Matériel',          'PC, imprimantes, périphériques, hardware...'),
('Autre',             'Demandes diverses non classifiées');

-- Lier chaque catégorie à son département correspondant
ALTER TABLE categories ADD COLUMN IF NOT EXISTS departement_id INT NULL;
ALTER TABLE categories ADD CONSTRAINT fk_categories_departement
    FOREIGN KEY (departement_id) REFERENCES departements(id) ON DELETE SET NULL;

UPDATE categories SET departement_id = 1 WHERE id = 1; -- Support Microsoft
UPDATE categories SET departement_id = 2 WHERE id = 2; -- Accès → Accès & Sécurité
UPDATE categories SET departement_id = 3 WHERE id = 3; -- Réseau
UPDATE categories SET departement_id = 4 WHERE id = 4; -- Logiciel
UPDATE categories SET departement_id = 5 WHERE id = 5; -- Matériel
UPDATE categories SET departement_id = 6 WHERE id = 6; -- Autre

-- Migrer employes.departement_id pour référencer departements au lieu de categories
-- Les IDs sont identiques (1→1, 3→3, 5→5), aucune donnée perdue
ALTER TABLE employes DROP FOREIGN KEY fk_employes_departement;
ALTER TABLE employes ADD CONSTRAINT fk_employes_departement
    FOREIGN KEY (departement_id) REFERENCES departements(id) ON DELETE SET NULL;

SET FOREIGN_KEY_CHECKS = 1;
