-- Migration 004 : Ajout du champ est_sla_depasse pour le suivi des violations SLA
ALTER TABLE tickets
  ADD COLUMN est_sla_depasse BOOLEAN NOT NULL DEFAULT FALSE AFTER date_echeance_sla;

-- Mettre à jour les tickets existants déjà en retard
UPDATE tickets
SET est_sla_depasse = TRUE
WHERE date_echeance_sla IS NOT NULL
  AND date_echeance_sla < NOW()
  AND statut NOT IN ('RESOLU', 'FERME');
