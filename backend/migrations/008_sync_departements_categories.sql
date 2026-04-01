-- 1. Créer la table departements si elle n'existe pas
CREATE TABLE IF NOT EXISTS departements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL UNIQUE,
  description TEXT
);

-- 2. Insérer les départements correspondant aux catégories (exemple générique)
INSERT IGNORE INTO departements (nom, description) VALUES
('Support Microsoft', 'Problèmes liés à Office 365, Teams, SharePoint...'),
('Accès', 'Problèmes de mots de passe, comptes bloqués...'),
('Réseau', 'Problèmes de connexion internet, VPN, Wi-Fi...'),
('Logiciel', 'Problèmes avec les applications métiers et logiciels...'),
('Matériel', 'Problèmes imprimantes, ordinateurs, périphériques...'),
('Autre', 'Autres demandes non classifiées');

-- 3. Ajouter la colonne departement_id à categories si elle n'existe pas déjà
ALTER TABLE categories ADD COLUMN IF NOT EXISTS departement_id INT NULL;

-- 4. Mettre à jour categories pour lier chaque catégorie à son département (par nom)
UPDATE categories c
JOIN departements d ON c.nom = d.nom
SET c.departement_id = d.id;

-- 5. Mettre à jour les techniciens pour qu'ils aient le bon departement_id (exemple)
-- (À adapter selon votre logique métier)
-- UPDATE employes SET departement_id = (SELECT departement_id FROM categories WHERE id = employes.departement_id) WHERE role = 'technicien';

-- 6. Ajouter la contrainte de clé étrangère si besoin
ALTER TABLE categories ADD CONSTRAINT fk_categories_departement FOREIGN KEY (departement_id) REFERENCES departements(id) ON DELETE SET NULL;
