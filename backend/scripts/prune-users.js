/*
  Prune users: keep only the first three accounts by createdAt, delete all others.
  WARNING: This is destructive. Run with --apply to actually delete.

  Usage:
    node backend/scripts/prune-users.js           # dry run
    node backend/scripts/prune-users.js --apply   # perform deletion
*/

const { Op } = require('sequelize');
const { sequelize, 
  User,
  Enrollment,
  Attendance,
  Grade,
  Payment,
  Notification,
  Course,
  Job,
  JobApplication,
  Exam,
  ExamSession,
  ExamResult,
  Question,
  BonafideCertificate,
  AttendanceSession,
} = require('../models');

async function main() {
  const apply = process.argv.includes('--apply');

  await sequelize.authenticate();

  // Get ordered users
  const users = await User.findAll({
    order: [['createdAt', 'ASC']],
    attributes: ['id', 'email', 'userType', 'createdAt']
  });

  if (users.length <= 3) {
    console.log(`Found ${users.length} users — nothing to prune.`);
    process.exit(0);
  }

  const keep = users.slice(0, 3);
  const prune = users.slice(3);

  const keepIds = keep.map(u => u.id);
  const pruneIds = prune.map(u => u.id);

  console.log('Keeping first three accounts:');
  keep.forEach(u => console.log(` - ${u.id} ${u.email} (${u.userType}) createdAt=${u.createdAt.toISOString()}`));
  console.log(`\nPruning ${prune.length} accounts:`);
  prune.forEach(u => console.log(` - ${u.id} ${u.email} (${u.userType})`));

  if (!apply) {
    console.log('\nDry-run complete. Re-run with --apply to perform deletion.');
    process.exit(0);
  }

  await sequelize.transaction(async (t) => {
    // Identify dependents
    const courses = await Course.findAll({ where: { facultyId: { [Op.in]: pruneIds } }, transaction: t, attributes: ['id'] });
    const courseIds = courses.map(c => c.id);

    const enrollmentsByStudent = await Enrollment.findAll({ where: { studentId: { [Op.in]: pruneIds } }, transaction: t, attributes: ['id'] });
    const enrollmentsByCourse = courseIds.length ? await Enrollment.findAll({ where: { courseId: { [Op.in]: courseIds } }, transaction: t, attributes: ['id'] }) : [];
    const enrollmentIds = [...new Set([...enrollmentsByStudent, ...enrollmentsByCourse].map(e => e.id))];

    // Exams created/updated by pruned users
    const exams = await Exam.findAll({ where: { [Op.or]: [{ createdBy: { [Op.in]: pruneIds } }, { updatedBy: { [Op.in]: pruneIds } }] }, transaction: t, attributes: ['id'] });
    const examIds = exams.map(e => e.id);

    // Exam sessions for pruned students or for pruned exams
    const examSessions = await ExamSession.findAll({ where: { [Op.or]: [ { studentId: { [Op.in]: pruneIds } }, ...(examIds.length ? [{ examId: { [Op.in]: examIds } }] : []) ] }, transaction: t, attributes: ['id'] });
    const examSessionIds = examSessions.map(s => s.id);

    // Attendance sessions created by pruned faculty or for courses to be deleted
    const attnSessionsWhere = { [Op.or]: [ { facultyId: { [Op.in]: pruneIds } } ] };
    if (courseIds.length) attnSessionsWhere[Op.or].push({ courseId: { [Op.in]: courseIds } });

    // Delete in dependency-safe order

    // 1) Attendance records
    const attnWhere = { [Op.or]: [
      { studentId: { [Op.in]: pruneIds } },
      { markedBy: { [Op.in]: pruneIds } },
    ] };
    if (courseIds.length) attnWhere[Op.or].push({ courseId: { [Op.in]: courseIds } });
    if (enrollmentIds.length) attnWhere[Op.or].push({ enrollmentId: { [Op.in]: enrollmentIds } });
    await Attendance.destroy({ where: attnWhere, transaction: t });

    // 2) Grades
    const gradeWhere = { [Op.or]: [
      { studentId: { [Op.in]: pruneIds } },
      { gradedBy: { [Op.in]: pruneIds } },
    ] };
    if (courseIds.length) gradeWhere[Op.or].push({ courseId: { [Op.in]: courseIds } });
    if (enrollmentIds.length) gradeWhere[Op.or].push({ enrollmentId: { [Op.in]: enrollmentIds } });
    await Grade.destroy({ where: gradeWhere, transaction: t });

    // 3) ExamResults (by student, gradedBy, reviewedBy, by exam, by session)
    const examResultWhere = { [Op.or]: [
      { studentId: { [Op.in]: pruneIds } },
      { gradedBy: { [Op.in]: pruneIds } },
      { reviewedBy: { [Op.in]: pruneIds } },
    ] };
    if (examIds.length) examResultWhere[Op.or].push({ examId: { [Op.in]: examIds } });
    if (examSessionIds.length) examResultWhere[Op.or].push({ examSessionId: { [Op.in]: examSessionIds } });
    await ExamResult.destroy({ where: examResultWhere, transaction: t });

    // 4) ExamSessions
    if (examSessionIds.length) {
      await ExamSession.destroy({ where: { id: { [Op.in]: examSessionIds } }, transaction: t });
    }

    // 5) Exam Questions for exams to be removed
    if (examIds.length) {
      await Question.destroy({ where: { examId: { [Op.in]: examIds } }, transaction: t });
    }

    // 6) Exams
    if (examIds.length) {
      await Exam.destroy({ where: { id: { [Op.in]: examIds } }, transaction: t });
    }

    // 7) Job Applications (by student, reviewer, or job that will be deleted later)
    const jobs = await Job.findAll({ where: { [Op.or]: [{ createdBy: { [Op.in]: pruneIds } }, { updatedBy: { [Op.in]: pruneIds } }] }, transaction: t, attributes: ['id'] });
    const jobIds = jobs.map(j => j.id);
    const jobAppWhere = { [Op.or]: [ { studentId: { [Op.in]: pruneIds } }, { reviewedBy: { [Op.in]: pruneIds } } ] };
    if (jobIds.length) jobAppWhere[Op.or].push({ jobId: { [Op.in]: jobIds } });
    await JobApplication.destroy({ where: jobAppWhere, transaction: t });

    // 8) Jobs
    if (jobIds.length) {
      await Job.destroy({ where: { id: { [Op.in]: jobIds } }, transaction: t });
    }

    // 9) Bonafide Certificates (request/issuer/student)
    await BonafideCertificate.destroy({ where: { [Op.or]: [ { studentId: { [Op.in]: pruneIds } }, { issuedBy: { [Op.in]: pruneIds } } ] }, transaction: t });

    // 10) Notifications (sender/recipient)
    await Notification.destroy({ where: { [Op.or]: [ { senderId: { [Op.in]: pruneIds } }, { recipientId: { [Op.in]: pruneIds } } ] }, transaction: t });

    // 11) Payments (student + staff roles)
    await Payment.destroy({ where: { [Op.or]: [
      { studentId: { [Op.in]: pruneIds } },
      { collectedBy: { [Op.in]: pruneIds } },
      { verifiedBy: { [Op.in]: pruneIds } },
      { refundBy: { [Op.in]: pruneIds } },
    ] }, transaction: t });

    // 12) Attendance Sessions (faculty or course)
    await AttendanceSession.destroy({ where: attnSessionsWhere, transaction: t });

    // 13) Enrollments (by student or courses)
    if (enrollmentIds.length) {
      await Enrollment.destroy({ where: { id: { [Op.in]: enrollmentIds } }, transaction: t });
    }

    // 14) Courses taught by pruned faculty
    if (courseIds.length) {
      await Course.destroy({ where: { id: { [Op.in]: courseIds } }, transaction: t });
    }

    // 15) Finally, delete the users
    const deleted = await User.destroy({ where: { id: { [Op.in]: pruneIds } }, transaction: t });
    console.log(`Deleted ${deleted} users.`);
  });

  console.log('\n✅ Prune complete. Kept 3 users, deleted the rest with related records.');
}

main().catch(err => {
  console.error('Prune script error:', err);
  process.exit(1);
});
