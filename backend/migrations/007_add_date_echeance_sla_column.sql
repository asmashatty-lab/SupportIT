-- Migration 007 : Ajout de la colonne date_echeance_sla pour le suivi du SLA
ALTER TABLE tickets
  ADD COLUMN date_echeance_sla DATETIME NULL AFTER date_modification;