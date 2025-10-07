-- SQL to create recommended GIN indexes and FTS for JSONB/text columns
-- Run after the database schema is created and data migrated.

-- Use CONCURRENTLY to avoid long locks (requires autocommit, cannot be in a transaction)

-- Exam sessions: JSONB responses and suspiciousActivity
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exam_sessions_responses_gin ON exam_sessions USING gin (responses jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exam_sessions_suspicious_gin ON exam_sessions USING gin (suspicious_activity jsonb_path_ops);

-- Exam results: JSONB arrays/maps
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exam_results_qwm_gin ON exam_results USING gin (question_wise_marks jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exam_results_strengths_gin ON exam_results USING gin (strengths jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exam_results_weaknesses_gin ON exam_results USING gin (weaknesses jsonb_path_ops);

-- Bank questions and questions: options/tags
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_bank_questions_tags_gin ON bank_questions USING gin (tags jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_bank_questions_options_gin ON bank_questions USING gin (options jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_questions_options_gin ON questions USING gin (options jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_questions_tags_gin ON questions USING gin (tags jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_questions_attachments_gin ON questions USING gin (attachments jsonb_path_ops);

-- Jobs and applications: arrays
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_jobs_required_skills_gin ON Jobs USING gin (required_skills jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_jobs_preferred_skills_gin ON Jobs USING gin (preferred_skills jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_jobs_eligible_depts_gin ON Jobs USING gin (eligible_departments jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_jobs_eligible_years_gin ON Jobs USING gin (eligible_years jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_job_app_additional_docs_gin ON JobApplications USING gin (additional_documents jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_job_app_skills_highlight_gin ON JobApplications USING gin (skills_highlight jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_job_app_offer_details_gin ON JobApplications USING gin (offer_details jsonb_path_ops);

-- Payments: gateway response
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_gateway_response_gin ON Payments USING gin (gateway_response jsonb_path_ops);

-- Department: specializations, labFacilities
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_departments_specializations_gin ON departments USING gin (specializations jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_departments_lab_facilities_gin ON departments USING gin (lab_facilities jsonb_path_ops);

-- Users and FacultyAuth: JSONB blobs
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_assigned_depts_gin ON Users USING gin (assigned_departments jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_login_history_gin ON Users USING gin (login_history jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_permissions_gin ON Users USING gin (permissions jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_skills_gin ON Users USING gin (skills jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_security_questions_gin ON Users USING gin (security_questions jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_audit_log_gin ON Users USING gin (audit_log jsonb_path_ops);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_facultyauth_login_history_gin ON faculty_auth USING gin (login_history jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_facultyauth_permissions_gin ON faculty_auth USING gin (permissions jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_facultyauth_assigned_depts_gin ON faculty_auth USING gin (assigned_departments jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_facultyauth_security_questions_gin ON faculty_auth USING gin (security_questions jsonb_path_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_facultyauth_audit_log_gin ON faculty_auth USING gin (audit_log jsonb_path_ops);

-- Optional full-text search for long text content (questions, explanations, job descriptions)
-- Example for questions.question_text and questions.explanation:
-- ALTER TABLE questions ADD COLUMN IF NOT EXISTS search_vector tsvector;
-- UPDATE questions SET search_vector = to_tsvector('simple', coalesce(question_text,'') || ' ' || coalesce(explanation,''));
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_questions_fts ON questions USING gin (search_vector);
-- You can maintain this via triggers or periodically with a job.
