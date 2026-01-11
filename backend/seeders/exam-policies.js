'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // First, fetch existing university and department data
      const universities = await queryInterface.sequelize.query(
        'SELECT id, name FROM universities ORDER BY id',
        { transaction, type: Sequelize.QueryTypes.SELECT }
      );

      const departments = await queryInterface.sequelize.query(
        'SELECT id, name, university_id FROM departments ORDER BY id',
        { transaction, type: Sequelize.QueryTypes.SELECT }
      );

      console.log(`Found ${universities.length} universities and ${departments.length} departments`);

      // Create exam policies for different university types
      const examPolicies = [];

      // 1. Default global policy (if not exists)
      const existingGlobalPolicy = await queryInterface.sequelize.query(
        'SELECT id FROM exam_policies WHERE university_id IS NULL AND department_id IS NULL',
        { transaction, type: Sequelize.QueryTypes.SELECT }
      );

      if (existingGlobalPolicy.length === 0) {
        examPolicies.push({
          name: 'Default University Policy',
          description: 'Default exam and backlog policy for all universities',
          university_id: null,
          department_id: null,
          max_backlog_attempts: 3,
          backlog_deadline_semesters: 4,
          year_down_credit_threshold: 0.50,
          year_down_grace_credits: 5.00,
          backlog_exam_fee_per_subject: 500.00,
          regular_exam_fee: 1500.00,
          theory_pass_marks: 40.00,
          practical_pass_marks: 40.00,
          termwork_pass_marks: 40.00,
          is_active: true,
          effective_from: new Date(),
          effective_to: null,
          created_at: new Date(),
          updated_at: new Date()
        });
      }

      // 2. Create university-specific policies based on university types
      for (const university of universities) {
        let policyName, description, config;

        // Determine policy configuration based on university name patterns
        if (university.name.toLowerCase().includes('engineering') || 
            university.name.toLowerCase().includes('technical')) {
          
          policyName = `${university.name} Engineering Policy`;
          description = `Exam policy for engineering programs at ${university.name}`;
          config = {
            max_backlog_attempts: 4,
            backlog_deadline_semesters: 6,
            year_down_credit_threshold: 0.45,
            year_down_grace_credits: 8.00,
            backlog_exam_fee_per_subject: 750.00,
            regular_exam_fee: 2000.00,
            theory_pass_marks: 40.00,
            practical_pass_marks: 40.00,
            termwork_pass_marks: 40.00
          };

        } else if (university.name.toLowerCase().includes('medical') || 
                   university.name.toLowerCase().includes('health')) {
          
          policyName = `${university.name} Medical Policy`;
          description = `Exam policy for medical programs at ${university.name}`;
          config = {
            max_backlog_attempts: 2,
            backlog_deadline_semesters: 4,
            year_down_credit_threshold: 0.60,
            year_down_grace_credits: 3.00,
            backlog_exam_fee_per_subject: 1000.00,
            regular_exam_fee: 2500.00,
            theory_pass_marks: 50.00,
            practical_pass_marks: 50.00,
            termwork_pass_marks: 50.00
          };

        } else if (university.name.toLowerCase().includes('management') || 
                   university.name.toLowerCase().includes('business')) {
          
          policyName = `${university.name} Management Policy`;
          description = `Exam policy for management programs at ${university.name}`;
          config = {
            max_backlog_attempts: 3,
            backlog_deadline_semesters: 4,
            year_down_credit_threshold: 0.55,
            year_down_grace_credits: 6.00,
            backlog_exam_fee_per_subject: 600.00,
            regular_exam_fee: 1800.00,
            theory_pass_marks: 45.00,
            practical_pass_marks: 45.00,
            termwork_pass_marks: 45.00
          };

        } else {
          // General university policy
          policyName = `${university.name} General Policy`;
          description = `General exam policy for ${university.name}`;
          config = {
            max_backlog_attempts: 3,
            backlog_deadline_semesters: 4,
            year_down_credit_threshold: 0.50,
            year_down_grace_credits: 5.00,
            backlog_exam_fee_per_subject: 500.00,
            regular_exam_fee: 1500.00,
            theory_pass_marks: 40.00,
            practical_pass_marks: 40.00,
            termwork_pass_marks: 40.00
          };
        }

        // Check if policy already exists for this university
        const existingPolicy = await queryInterface.sequelize.query(
          'SELECT id FROM exam_policies WHERE university_id = ? AND department_id IS NULL',
          { replacements: [university.id], transaction, type: Sequelize.QueryTypes.SELECT }
        );

        if (existingPolicy.length === 0) {
          examPolicies.push({
            name: policyName,
            description: description,
            university_id: university.id,
            department_id: null,
            ...config,
            is_active: true,
            effective_from: new Date(),
            effective_to: null,
            created_at: new Date(),
            updated_at: new Date()
          });
        }
      }

      // 3. Create department-specific policies for special departments
      const specialDepartments = departments.filter(dept => 
        dept.name.toLowerCase().includes('computer') ||
        dept.name.toLowerCase().includes('electronics') ||
        dept.name.toLowerCase().includes('mechanical') ||
        dept.name.toLowerCase().includes('civil') ||
        dept.name.toLowerCase().includes('pharmacy') ||
        dept.name.toLowerCase().includes('biotechnology')
      );

      for (const dept of specialDepartments) {
        let policyName, description, config;

        if (dept.name.toLowerCase().includes('computer')) {
          policyName = `${dept.name} Department Policy`;
          description = `Specialized policy for Computer Science/Engineering department`;
          config = {
            max_backlog_attempts: 4,
            backlog_deadline_semesters: 6,
            year_down_credit_threshold: 0.45,
            year_down_grace_credits: 8.00,
            backlog_exam_fee_per_subject: 800.00,
            regular_exam_fee: 2200.00,
            theory_pass_marks: 40.00,
            practical_pass_marks: 40.00,
            termwork_pass_marks: 40.00
          };

        } else if (dept.name.toLowerCase().includes('electronics')) {
          policyName = `${dept.name} Department Policy`;
          description = `Specialized policy for Electronics/ECE department`;
          config = {
            max_backlog_attempts: 4,
            backlog_deadline_semesters: 6,
            year_down_credit_threshold: 0.45,
            year_down_grace_credits: 7.00,
            backlog_exam_fee_per_subject: 750.00,
            regular_exam_fee: 2000.00,
            theory_pass_marks: 40.00,
            practical_pass_marks: 40.00,
            termwork_pass_marks: 40.00
          };

        } else if (dept.name.toLowerCase().includes('pharmacy')) {
          policyName = `${dept.name} Department Policy`;
          description = `Specialized policy for Pharmacy department`;
          config = {
            max_backlog_attempts: 2,
            backlog_deadline_semesters: 4,
            year_down_credit_threshold: 0.55,
            year_down_grace_credits: 4.00,
            backlog_exam_fee_per_subject: 900.00,
            regular_exam_fee: 2300.00,
            theory_pass_marks: 45.00,
            practical_pass_marks: 45.00,
            termwork_pass_marks: 45.00
          };

        } else {
          // General engineering department
          policyName = `${dept.name} Department Policy`;
          description = `Specialized policy for ${dept.name} department`;
          config = {
            max_backlog_attempts: 3,
            backlog_deadline_semesters: 5,
            year_down_credit_threshold: 0.50,
            year_down_grace_credits: 6.00,
            backlog_exam_fee_per_subject: 650.00,
            regular_exam_fee: 1800.00,
            theory_pass_marks: 40.00,
            practical_pass_marks: 40.00,
            termwork_pass_marks: 40.00
          };
        }

        // Check if department policy already exists
        const existingDeptPolicy = await queryInterface.sequelize.query(
          'SELECT id FROM exam_policies WHERE university_id = ? AND department_id = ?',
          { replacements: [dept.university_id, dept.id], transaction, type: Sequelize.QueryTypes.SELECT }
        );

        if (existingDeptPolicy.length === 0) {
          examPolicies.push({
            name: policyName,
            description: description,
            university_id: dept.university_id,
            department_id: dept.id,
            ...config,
            is_active: true,
            effective_from: new Date(),
            effective_to: null,
            created_at: new Date(),
            updated_at: new Date()
          });
        }
      }

      // 4. Create some historical policies (inactive) for testing
      if (universities.length > 0) {
        const testUniversity = universities[0];
        
        examPolicies.push({
          name: `${testUniversity.name} Legacy Policy 2023`,
          description: `Historical policy for ${testUniversity.name} - Academic Year 2023`,
          university_id: testUniversity.id,
          department_id: null,
          max_backlog_attempts: 2,
          backlog_deadline_semesters: 3,
          year_down_credit_threshold: 0.60,
          year_down_grace_credits: 3.00,
          backlog_exam_fee_per_subject: 400.00,
          regular_exam_fee: 1200.00,
          theory_pass_marks: 35.00,
          practical_pass_marks: 35.00,
          termwork_pass_marks: 35.00,
          is_active: false,
          effective_from: new Date('2023-01-01'),
          effective_to: new Date('2023-12-31'),
          created_at: new Date(),
          updated_at: new Date()
        });
      }

      // Insert all policies
      if (examPolicies.length > 0) {
        await queryInterface.bulkInsert('exam_policies', examPolicies, { transaction });
        console.log(`✅ Inserted ${examPolicies.length} exam policies`);
      } else {
        console.log('ℹ️  No new exam policies to insert - all already exist');
      }

      // 5. Create some test backlog and year status data if we have students
      const students = await queryInterface.sequelize.query(
        'SELECT id FROM users WHERE user_type = \'student\' LIMIT 5',
        { transaction, type: Sequelize.QueryTypes.SELECT }
      );

      const subjects = await queryInterface.sequelize.query(
        'SELECT id, total_credits FROM subjects LIMIT 10',
        { transaction, type: Sequelize.QueryTypes.SELECT }
      );

      if (students.length > 0 && subjects.length > 0) {
        console.log('📝 Creating sample backlog and year status data...');
        
        // Create some sample backlogs
        const sampleBacklogs = [];
        const sampleYearStatuses = [];

        for (let i = 0; i < Math.min(students.length, 3); i++) {
          const student = students[i];
          const subject = subjects[i % subjects.length];
          
          // Sample backlog
          sampleBacklogs.push({
            student_id: student.id,
            subject_id: subject.id,
            original_semester: 2,
            current_semester: 4,
            failed_components: JSON.stringify(['theory']),
            credits_lost: subject.total_credits * 0.5, // Theory credits lost
            attempts_count: 1,
            max_attempts: 3,
            deadline_semester: 6,
            status: 'ACTIVE',
            is_deadline_missed: false,
            last_attempt_semester: 3,
            last_attempt_result: JSON.stringify({
              theory: { marks: 35, pass: false },
              practical: { marks: 85, pass: true },
              termwork: { marks: 75, pass: true }
            }),
            cleared_at: null,
            created_at: new Date(),
            updated_at: new Date()
          });

          // Sample year status
          sampleYearStatuses.push({
            student_id: student.id,
            academic_year: 2,
            evaluation_semester: 4,
            total_credits_required: 60.00,
            credits_earned: 45.50,
            credit_percentage: 75.83,
            backlog_count: 1,
            year_down_threshold: 0.50,
            grace_credits: 5.00,
            is_year_down: false,
            promotion_eligible: true,
            year_down_reason: null,
            recommendations: JSON.stringify([
              'Focus on theory preparation',
              'Attend remedial classes',
              'Clear backlog in next attempt'
            ]),
            next_evaluation_semester: 6,
            created_at: new Date(),
            updated_at: new Date()
          });
        }

        if (sampleBacklogs.length > 0) {
          await queryInterface.bulkInsert('backlogs', sampleBacklogs, { transaction });
          console.log(`✅ Inserted ${sampleBacklogs.length} sample backlogs`);
        }

        if (sampleYearStatuses.length > 0) {
          await queryInterface.bulkInsert('student_year_statuses', sampleYearStatuses, { transaction });
          console.log(`✅ Inserted ${sampleYearStatuses.length} sample year statuses`);
        }
      }

      await transaction.commit();
      console.log('✅ Exam policies seeder completed successfully');

    } catch (error) {
      await transaction.rollback();
      console.error('❌ Error in exam policies seeder:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // Remove sample data
      await queryInterface.bulkDelete('student_year_statuses', null, { transaction });
      await queryInterface.bulkDelete('backlogs', null, { transaction });
      await queryInterface.bulkDelete('exam_policies', null, { transaction });

      await transaction.commit();
      console.log('✅ Exam policies seeder rollback completed');

    } catch (error) {
      await transaction.rollback();
      console.error('❌ Error in exam policies seeder rollback:', error);
      throw error;
    }
  }
};
