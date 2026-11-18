-- Migration: 0013_performance_indexes
-- Purpose: Add HNSW vector index on resource_chunks.embedding for fast cosine-similarity
--          RAG search, and btree indexes on the hot query columns of student_misconceptions.

-- ─── Vector index (pgvector HNSW) ──────────────────────────────────────────
-- Uses cosine distance (vector_cosine_ops) to match the orderBy(cosineDistance(...))
-- call in rag.service.ts. HNSW gives sub-linear ANN search at the cost of a one-time
-- build; suitable for Supabase / Render Postgres with pgvector ≥ 0.5.
CREATE INDEX IF NOT EXISTS idx_resource_chunks_embedding_hnsw
    ON resource_chunks
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

-- ─── student_misconceptions hot-path indexes ────────────────────────────────
-- getTodaysSyncContent queries: WHERE user_id = ? (all weaknesses for a user)
CREATE INDEX IF NOT EXISTS idx_student_misconceptions_user_id
    ON student_misconceptions (user_id);

-- evaluateProbeResponse queries: WHERE user_id = ? AND milestone_id = ? AND status = 'active'
CREATE INDEX IF NOT EXISTS idx_student_misconceptions_user_milestone_status
    ON student_misconceptions (user_id, milestone_id, status);

-- ─── resource_chunks lookup by document ─────────────────────────────────────
-- processResourceDocument inserts chunks in order; queries filter by document_id.
CREATE INDEX IF NOT EXISTS idx_resource_chunks_document_id
    ON resource_chunks (document_id);

