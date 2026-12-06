-- Offre gratuite : activée sans paiement, limitée à 20 invités.
ALTER TYPE "Plan" ADD VALUE IF NOT EXISTS 'GRATUIT' BEFORE 'ESSENTIEL';
