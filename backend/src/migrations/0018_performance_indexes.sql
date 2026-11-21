-- Migration: 0018_performance_indexes
-- Purpose: Add B-tree indexes on foreign keys and high-frequency filter columns
--          for roadmap, milestones, and concept_probes to prevent table scans.

-- 1. Roadmap lookup indexes
CREATE INDEX IF NOT EXISTS idx_roadmap_user_id
    ON roadmap (user_id);

CREATE INDEX IF NOT EXISTS idx_roadmap_user_status_type
    ON roadmap (user_id, status, type);

-- 2. Milestones by roadmap lookup index
CREATE INDEX IF NOT EXISTS idx_milestones_roadmap_id
    ON milestones (roadmap_id);

-- 3. Concept probes by user and milestone lookup indexes
CREATE INDEX IF NOT EXISTS idx_concept_probes_user_id
    ON concept_probes (user_id);

CREATE INDEX IF NOT EXISTS idx_concept_probes_milestone_id
    ON concept_probes (milestone_id);

CREATE INDEX IF NOT EXISTS idx_concept_probes_user_created
    ON concept_probes (user_id, created_at);

