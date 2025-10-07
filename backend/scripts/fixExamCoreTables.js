#!/usr/bin/env node
/*
  Create core exam tables (exams, questions, exam_sessions, exam_results) if missing,
  with underscored columns and required indexes.
  Run: node scripts/fixExamCoreTables.js
*/
require('dotenv').config();
const { sequelize } = require('../models');

async function tableExists(name){
  const [rows] = await sequelize.query(`SHOW TABLES LIKE '${name}'`);
  return rows.length > 0;
}

(async () => {
  try {
    await sequelize.authenticate();

    // exams
    if (!(await tableExists('exams'))){
      console.log('Creating exams table...');
      await sequelize.query(`CREATE TABLE exams (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        subject VARCHAR(100) NOT NULL,
        department VARCHAR(100) NOT NULL,
        year INT NOT NULL,
        semester INT NOT NULL,
        exam_type ENUM('mid-term','final','quiz','assignment','practical') NOT NULL DEFAULT 'quiz',
        total_marks INT NOT NULL DEFAULT 100,
        passing_marks INT NOT NULL DEFAULT 40,
        duration INT NOT NULL DEFAULT 60,
        start_time DATETIME NOT NULL,
        end_time DATETIME NOT NULL,
        instructions TEXT NULL,
        is_published TINYINT(1) NOT NULL DEFAULT 0,
        allow_late_submission TINYINT(1) NOT NULL DEFAULT 0,
        late_submission_penalty INT NOT NULL DEFAULT 10,
        max_attempts INT NOT NULL DEFAULT 1,
        shuffle_questions TINYINT(1) NOT NULL DEFAULT 0,
        shuffle_options TINYINT(1) NOT NULL DEFAULT 0,
        show_results_immediately TINYINT(1) NOT NULL DEFAULT 0,
        allow_review_after_submission TINYINT(1) NOT NULL DEFAULT 1,
        created_by INT NOT NULL,
        updated_by INT NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        INDEX exams_dept_year_sem (department, year, semester),
        INDEX exams_subject (subject),
        INDEX exams_type (exam_type),
        INDEX exams_time (start_time, end_time),
        INDEX exams_publish_active (is_published, is_active),
        INDEX exams_created_by (created_by)
      ) ENGINE=InnoDB;`);
      console.log('Created exams. ✅');
    } else {
      console.log('exams table exists. ✅');
    }

    // questions
    if (!(await tableExists('questions'))){
      console.log('Creating questions table...');
      await sequelize.query(`CREATE TABLE questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        exam_id INT NOT NULL,
        question_text TEXT NOT NULL,
        question_type ENUM('multiple-choice','true-false','short-answer','essay','fill-in-blank') NOT NULL DEFAULT 'multiple-choice',
        marks INT NOT NULL DEFAULT 1,
        order_index INT NOT NULL DEFAULT 1,
        options JSON NULL,
        correct_answer TEXT NOT NULL,
        explanation TEXT NULL,
        difficulty ENUM('easy','medium','hard') NOT NULL DEFAULT 'medium',
        tags JSON NULL,
        attachments JSON NULL,
        is_required TINYINT(1) NOT NULL DEFAULT 1,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        CONSTRAINT fk_q_exam FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
        INDEX q_exam (exam_id),
        INDEX q_type (question_type),
        INDEX q_difficulty (difficulty),
        INDEX q_order (order_index),
        INDEX q_active (is_active),
        UNIQUE KEY uq_exam_order (exam_id, order_index)
      ) ENGINE=InnoDB;`);
      console.log('Created questions. ✅');
    } else {
      console.log('questions table exists. ✅');
    }

    // exam_sessions
    if (!(await tableExists('exam_sessions'))){
      console.log('Creating exam_sessions table...');
      await sequelize.query(`CREATE TABLE exam_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        exam_id INT NOT NULL,
        student_id INT NOT NULL,
        attempt_number INT NOT NULL DEFAULT 1,
        started_at DATETIME NOT NULL,
        submitted_at DATETIME NULL,
        time_spent INT NULL,
        status ENUM('in-progress','submitted','auto-submitted','abandoned') NOT NULL DEFAULT 'in-progress',
        responses JSON NULL,
        ip_address VARCHAR(45) NULL,
        user_agent TEXT NULL,
        browser_fingerprint VARCHAR(255) NULL,
        tab_switches INT NOT NULL DEFAULT 0,
        suspicious_activity JSON NULL,
        warnings INT NOT NULL DEFAULT 0,
        is_late_submission TINYINT(1) NOT NULL DEFAULT 0,
        penalty_applied INT NOT NULL DEFAULT 0,
        auto_graded TINYINT(1) NOT NULL DEFAULT 0,
        needs_manual_grading TINYINT(1) NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        CONSTRAINT fk_es_exam FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
        INDEX es_exam (exam_id),
        INDEX es_student (student_id),
        INDEX es_status (status),
        INDEX es_started (started_at),
        INDEX es_submitted (submitted_at),
        INDEX es_manual (needs_manual_grading),
        UNIQUE KEY uq_attempt (exam_id, student_id, attempt_number)
      ) ENGINE=InnoDB;`);
      console.log('Created exam_sessions. ✅');
    } else {
      console.log('exam_sessions table exists. ✅');
    }

    // exam_results
    if (!(await tableExists('exam_results'))){
      console.log('Creating exam_results table...');
      await sequelize.query(`CREATE TABLE exam_results (
        id INT AUTO_INCREMENT PRIMARY KEY,
        exam_session_id INT NOT NULL UNIQUE,
        exam_id INT NOT NULL,
        student_id INT NOT NULL,
        total_marks INT NOT NULL,
        obtained_marks DECIMAL(5,2) NOT NULL DEFAULT 0,
        percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
        grade VARCHAR(5) NULL,
        passed TINYINT(1) NOT NULL DEFAULT 0,
        \`rank\` INT NULL,
        question_wise_marks JSON NULL,
        auto_graded_marks DECIMAL(5,2) NOT NULL DEFAULT 0,
        manual_graded_marks DECIMAL(5,2) NOT NULL DEFAULT 0,
        bonus_marks DECIMAL(5,2) NOT NULL DEFAULT 0,
        penalty_marks DECIMAL(5,2) NOT NULL DEFAULT 0,
        feedback TEXT NULL,
        strengths JSON NULL,
        weaknesses JSON NULL,
        suggestions TEXT NULL,
        graded_by INT NULL,
        graded_at DATETIME NULL,
        published_at DATETIME NULL,
        is_published TINYINT(1) NOT NULL DEFAULT 0,
        is_review_requested TINYINT(1) NOT NULL DEFAULT 0,
        reviewed_by INT NULL,
        reviewed_at DATETIME NULL,
        review_comments TEXT NULL,
        final_marks DECIMAL(5,2) NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        CONSTRAINT fk_er_session FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE CASCADE,
        INDEX er_exam (exam_id),
        INDEX er_student (student_id),
        INDEX er_session (exam_session_id),
        INDEX er_percentage (percentage),
        INDEX er_rank (\`rank\`),
        INDEX er_graded_by (graded_by),
        INDEX er_published (is_published),
        INDEX er_review (is_review_requested),
        INDEX er_graded_at (graded_at),
        UNIQUE KEY uq_exam_student_session (exam_id, student_id, exam_session_id)
      ) ENGINE=InnoDB;`);
      console.log('Created exam_results. ✅');
    } else {
      console.log('exam_results table exists. ✅');
    }

    console.log('All core exam tables ensured. ✅');
    process.exit(0);
  } catch (e) {
    console.error('❌ Failed to ensure exam tables:', e.message || e);
    process.exit(1);
  }
})();
