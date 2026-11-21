-- Migration: 0018_performance_indexes_down
-- Purpose: Rollback indexes created in 0018_performance_indexes.

DROP INDEX IF EXISTS idx_roadmap_user_id;
DROP INDEX IF EXISTS idx_roadmap_user_status_type;
DROP INDEX IF EXISTS idx_milestones_roadmap_id;
DROP INDEX IF EXISTS idx_concept_probes_user_id;
DROP INDEX IF EXISTS idx_concept_probes_milestone_id;
DROP INDEX IF EXISTS idx_concept_probes_user_created;

