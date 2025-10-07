require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const { sequelize } = require('../config/database');
const { University, Department, Subject, User, Course } = require('../models');

function getCurrentAcademicYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1..12
  // Academic year starts in July (7)
  if (month >= 7) {
    return `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
  } else {
    return `${year - 1}-${String(year % 100).padStart(2, '0')}`;
  }
}

function semForYearAndIndex(year, index) {
  // index 0 => first subject of that year; index 1 => second subject of that year
  // year 1 -> sem 1 and 2; year 2 -> sem 3 and 4; year 3 -> sem 5 and 6; year 4 -> sem 7 and 8
  const base = (year - 1) * 2;
  return base + 1 + index; // returns 1..8
}

async function ensureSubjectsForDepartment(dept, uniId) {
  // For each year 1..4, ensure 2 subjects exist.
  // Subject codes and names derived from dept.code and year.
  const createdSubjects = [];
  for (let year = 1; year <= 4; year++) {
    for (let i = 0; i < 2; i++) {
      const code = `${dept.code}${year}S${i + 1}`; // e.g., CSE1S1
      let sub = await Subject.findOne({ where: { code } });
      if (!sub) {
        sub = await Subject.create({
          name: `${dept.name} Y${year} Subject ${i + 1}`,
          code,
          universityId: uniId,
          departmentId: dept.id,
          department: dept.name,
          year,
          credits: 3,
          isActive: true,
        });
        createdSubjects.push(sub);
        console.log(`Created subject ${sub.code} (${sub.name}) for ${dept.code}`);
      }
    }
  }
  return createdSubjects;
}

async function ensureCoursesForFacultyInDept(dept, uniId, academicYear) {
  const faculty = await User.findAll({ where: { userType: 'faculty', departmentId: dept.id, isActive: true } });
  if (faculty.length === 0) {
    console.log(`No faculty in department ${dept.code}, skipping course assignment.`);
    return;
  }

  for (const year of [1, 2, 3, 4]) {
    const subs = await Subject.findAll({ where: { departmentId: dept.id, year, isActive: true } });
    // Pick up to 2 subjects for the year (createSubjectsForDepartment guarantees at least 2)
    const chosen = subs.slice(0, 2);
    for (const f of faculty) {
      for (let i = 0; i < chosen.length; i++) {
        const subject = chosen[i];
        const semester = semForYearAndIndex(year, i);
        const uniqueKey = { subjectId: subject.id, facultyId: f.id, academicYear, semester };
        const [course, created] = await Course.findOrCreate({
          where: uniqueKey,
          defaults: {
            subjectId: subject.id,
            facultyId: f.id,
            universityId: uniId,
            departmentId: dept.id,
            year,
            semester,
            academicYear,
            maxStudents: 60,
            currentEnrollment: 0,
            status: 'active',
            description: `${subject.name} taught by ${f.firstName || ''} ${f.lastName || ''}`.trim(),
            isActive: true,
          },
        });
        if (created) {
          console.log(`Assigned ${subject.code} (Y${year}, Sem ${semester}) to faculty ${f.email}`);
        }
      }
    }
  }
}

async function main() {
  try {
    console.log('Authenticating...');
    await sequelize.authenticate();
    console.log('DB connected.');

    const academicYear = getCurrentAcademicYear();
    const universities = await University.findAll({ where: { isActive: true } });
    if (universities.length === 0) throw new Error('No universities found.');

    for (const uni of universities) {
      const depts = await Department.findAll({ where: { universityId: uni.id, isActive: true } });
      if (depts.length === 0) {
        console.log(`No departments found for university ${uni.code || uni.id}`);
        continue;
      }
      for (const dept of depts) {
        // Create subjects (2 per year)
        await ensureSubjectsForDepartment(dept, uni.id);
        // Assign subjects as courses to all faculty in the dept
        await ensureCoursesForFacultyInDept(dept, uni.id, academicYear);
      }
    }

    console.log('✅ Seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

main();
