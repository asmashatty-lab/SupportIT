-- Migration 005 : Suppression de la table commentaires
-- Remplacée par le champ commentaire dans la table feedbacks

DROP TABLE IF EXISTS commentaires;
