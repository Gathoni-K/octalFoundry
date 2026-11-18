-- Rollback: 0013_performance_indexes
DROP INDEX IF EXISTS idx_resource_chunks_embedding_hnsw;
DROP INDEX IF EXISTS idx_student_misconceptions_user_id;
DROP INDEX IF EXISTS idx_student_misconceptions_user_milestone_status;
DROP INDEX IF EXISTS idx_resource_chunks_document_id;

