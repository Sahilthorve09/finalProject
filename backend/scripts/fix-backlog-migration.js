#!/usr/bin/env node
/**
 * Quick fix script to correct table and column names in backlog system files
 * This fixes the PascalCase/camelCase to snake_case conversion issues
 */

const fs = require('fs');
const path = require('path');

function fixMigrationFile() {
  const migrationPath = path.join(__dirname, '../migrations/add-backlog-system.js');
  let content = fs.readFileSync(migrationPath, 'utf8');

  // Fix all remaining CamelCase/PascalCase to snake_case
  const replacements = [
    // Queries
    ['SELECT id FROM "ExamPolicies"', 'SELECT id FROM exam_policies'],
    ['WHERE "universityId"', 'WHERE university_id'],
    ['WHERE "departmentId"', 'WHERE department_id'],
    ['SELECT id FROM "Users"', 'SELECT id FROM users'],
    ['SELECT id, "totalCredits" FROM "Subjects"', 'SELECT id, total_credits FROM subjects'],
    
    // Column references in config objects
    ['maxBacklogAttempts:', 'max_backlog_attempts:'],
    ['backlogDeadlineSemesters:', 'backlog_deadline_semesters:'],
    ['yearDownCreditThreshold:', 'year_down_credit_threshold:'],
    ['yearDownGraceCredits:', 'year_down_grace_credits:'],
    ['backlogExamFeePerSubject:', 'backlog_exam_fee_per_subject:'],
    ['regularExamFee:', 'regular_exam_fee:'],
    ['theoryPassMarks:', 'theory_pass_marks:'],
    ['practicalPassMarks:', 'practical_pass_marks:'],
    ['termworkPassMarks:', 'termwork_pass_marks:'],
    ['isActive:', 'is_active:'],
    ['effectiveFrom:', 'effective_from:'],
    ['effectiveTo:', 'effective_to:'],
    ['createdAt:', 'created_at:'],
    ['updatedAt:', 'updated_at:'],
    ['universityId:', 'university_id:'],
    ['departmentId:', 'department_id:'],
  ];

  replacements.forEach(([find, replace]) => {
    content = content.replace(new RegExp(find, 'g'), replace);
  });

  fs.writeFileSync(migrationPath, content);
  console.log('✅ Fixed migration file');
}

function fixSeederFile() {
  const seederPath = path.join(__dirname, '../seeders/exam-policies.js');
  let content = fs.readFileSync(seederPath, 'utf8');

  // Fix all remaining PascalCase/camelCase to snake_case
  const replacements = [
    // Table names in queries
    ['"Universities"', 'universities'],
    ['"Departments"', 'departments'],
    ['"ExamPolicies"', 'exam_policies'],
    ['"Backlogs"', 'backlogs'],
    ['"StudentYearStatuses"', 'student_year_statuses'],
    ['"Users"', 'users'],
    ['"Subjects"', 'subjects'],

    // Column names
    ['"universityId"', 'university_id'],
    ['"departmentId"', 'department_id'],
    ['"totalCredits"', 'total_credits'],
    ['"userType"', 'user_type'],

    // Object properties
    ['universityId:', 'university_id:'],
    ['departmentId:', 'department_id:'],
    ['maxBacklogAttempts:', 'max_backlog_attempts:'],
    ['backlogDeadlineSemesters:', 'backlog_deadline_semesters:'],
    ['yearDownCreditThreshold:', 'year_down_credit_threshold:'],
    ['yearDownGraceCredits:', 'year_down_grace_credits:'],
    ['backlogExamFeePerSubject:', 'backlog_exam_fee_per_subject:'],
    ['regularExamFee:', 'regular_exam_fee:'],
    ['theoryPassMarks:', 'theory_pass_marks:'],
    ['practicalPassMarks:', 'practical_pass_marks:'],
    ['termworkPassMarks:', 'termwork_pass_marks:'],
    ['isActive:', 'is_active:'],
    ['effectiveFrom:', 'effective_from:'],
    ['effectiveTo:', 'effective_to:'],
    ['createdAt:', 'created_at:'],
    ['updatedAt:', 'updated_at:'],

    // Access patterns
    ['dept.universityId', 'dept.university_id'],
    ['subject.totalCredits', 'subject.total_credits'],

    // Bulk insert table names
    ['bulkInsert(\'ExamPolicies\'', 'bulkInsert(\'exam_policies\''],
    ['bulkInsert(\'Backlogs\'', 'bulkInsert(\'backlogs\''],
    ['bulkInsert(\'StudentYearStatuses\'', 'bulkInsert(\'student_year_statuses\''],
    ['bulkDelete(\'StudentYearStatuses\'', 'bulkDelete(\'student_year_statuses\''],
    ['bulkDelete(\'Backlogs\'', 'bulkDelete(\'backlogs\''],
    ['bulkDelete(\'ExamPolicies\'', 'bulkDelete(\'exam_policies\''],

    // Sample data properties
    ['studentId:', 'student_id:'],
    ['subjectId:', 'subject_id:'],
    ['originalSemester:', 'original_semester:'],
    ['currentSemester:', 'current_semester:'],
    ['failedComponents:', 'failed_components:'],
    ['creditsLost:', 'credits_lost:'],
    ['attemptsCount:', 'attempts_count:'],
    ['maxAttempts:', 'max_attempts:'],
    ['deadlineSemester:', 'deadline_semester:'],
    ['isDeadlineMissed:', 'is_deadline_missed:'],
    ['lastAttemptSemester:', 'last_attempt_semester:'],
    ['lastAttemptResult:', 'last_attempt_result:'],
    ['clearedAt:', 'cleared_at:'],
    ['academicYear:', 'academic_year:'],
    ['evaluationSemester:', 'evaluation_semester:'],
    ['totalCreditsRequired:', 'total_credits_required:'],
    ['creditsEarned:', 'credits_earned:'],
    ['creditPercentage:', 'credit_percentage:'],
    ['backlogCount:', 'backlog_count:'],
    ['yearDownThreshold:', 'year_down_threshold:'],
    ['graceCredits:', 'grace_credits:'],
    ['isYearDown:', 'is_year_down:'],
    ['promotionEligible:', 'promotion_eligible:'],
    ['yearDownReason:', 'year_down_reason:'],
    ['nextEvaluationSemester:', 'next_evaluation_semester:']
  ];

  replacements.forEach(([find, replace]) => {
    content = content.replace(new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replace);
  });

  fs.writeFileSync(seederPath, content);
  console.log('✅ Fixed seeder file');
}

function main() {
  console.log('🔧 Fixing backlog system files to use snake_case...\n');
  
  try {
    fixMigrationFile();
    fixSeederFile();
    
    console.log('\n✅ All fixes applied successfully!');
    console.log('You can now run: node scripts/setup-backlog-system.js');
    
  } catch (error) {
    console.error('❌ Error applying fixes:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { fixMigrationFile, fixSeederFile };
