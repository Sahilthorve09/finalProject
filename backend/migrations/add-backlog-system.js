'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Update ExamResult to add component marks and pass flags
      await queryInterface.addColumn('exam_results', 'theory_marks', {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment: 'Marks for theory component'
      }, { transaction });

      await queryInterface.addColumn('exam_results', 'practical_marks', {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment: 'Marks for practical component'
      }, { transaction });

      await queryInterface.addColumn('exam_results', 'termwork_marks', {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment: 'Marks for termwork component'
      }, { transaction });

      await queryInterface.addColumn('exam_results', 'theory_pass', {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        comment: 'Pass status for theory component'
      }, { transaction });

      await queryInterface.addColumn('exam_results', 'practical_pass', {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        comment: 'Pass status for practical component'
      }, { transaction });

      await queryInterface.addColumn('exam_results', 'termwork_pass', {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        comment: 'Pass status for termwork component'
      }, { transaction });

      // 2. Create ExamPolicy table
      await queryInterface.createTable('exam_policies', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        university_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'universities',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL'
        },
        department_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'departments',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL'
        },
        name: {
          type: Sequelize.STRING(100),
          allowNull: false,
          comment: 'Policy name'
        },
        description: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Policy description'
        },
        // Backlog settings
        max_backlog_attempts: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 3,
          comment: 'Maximum backlog attempts allowed'
        },
        backlog_deadline_semesters: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 4,
          comment: 'Deadline for clearing backlogs in semesters'
        },
        // Year-down settings
        year_down_credit_threshold: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          defaultValue: 0.50,
          comment: 'Credit percentage threshold for year-down'
        },
        year_down_grace_credits: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          defaultValue: 5.00,
          comment: 'Grace credits allowed before year-down'
        },
        // Exam fees
        backlog_exam_fee_per_subject: {
          type: Sequelize.DECIMAL(8, 2),
          allowNull: false,
          defaultValue: 500.00,
          comment: 'Fee per backlog subject'
        },
        regular_exam_fee: {
          type: Sequelize.DECIMAL(8, 2),
          allowNull: false,
          defaultValue: 1500.00,
          comment: 'Regular semester exam fee'
        },
        // Component settings
        theory_pass_marks: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          defaultValue: 40.00,
          comment: 'Pass marks for theory component'
        },
        practical_pass_marks: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          defaultValue: 40.00,
          comment: 'Pass marks for practical component'
        },
        termwork_pass_marks: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          defaultValue: 40.00,
          comment: 'Pass marks for termwork component'
        },
        // Status and timestamps
        is_active: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true
        },
        effective_from: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        },
        effective_to: {
          type: Sequelize.DATE,
          allowNull: true
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        }
      }, { transaction });

      // 3. Create Backlog table
      await queryInterface.createTable('backlogs', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        student_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'users',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        subject_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'subjects',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        original_semester: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Semester when backlog was originally created'
        },
        current_semester: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Current semester of the system'
        },
        failed_components: {
          type: Sequelize.JSONB,
          allowNull: false,
          comment: 'Components that were failed: [theory, practical, termwork]'
        },
        credits_lost: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          comment: 'Credits lost due to failed components'
        },
        attempts_count: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
          comment: 'Number of attempts made'
        },
        max_attempts: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Maximum attempts allowed'
        },
        deadline_semester: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Semester by which backlog must be cleared'
        },
        status: {
          type: Sequelize.ENUM('ACTIVE', 'CLEARED', 'DEADLINE_MISSED'),
          allowNull: false,
          defaultValue: 'ACTIVE'
        },
        is_deadline_missed: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: false
        },
        last_attempt_semester: {
          type: Sequelize.INTEGER,
          allowNull: true,
          comment: 'Last semester when attempt was made'
        },
        last_attempt_result: {
          type: Sequelize.JSONB,
          allowNull: true,
          comment: 'Result of last attempt with component details'
        },
        cleared_at: {
          type: Sequelize.DATE,
          allowNull: true,
          comment: 'When the backlog was cleared'
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        }
      }, { transaction });

      // 4. Create StudentYearStatus table
      await queryInterface.createTable('student_year_statuses', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        student_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'users',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        academic_year: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Academic year (1, 2, 3, 4)'
        },
        evaluation_semester: {
          type: Sequelize.INTEGER,
          allowNull: false,
          comment: 'Semester when evaluation was done'
        },
        total_credits_required: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          comment: 'Total credits required for the year'
        },
        credits_earned: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          comment: 'Credits earned by the student'
        },
        credit_percentage: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          comment: 'Percentage of credits earned'
        },
        backlog_count: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
          comment: 'Number of active backlogs'
        },
        year_down_threshold: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          comment: 'Credit threshold for year-down'
        },
        grace_credits: {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: false,
          comment: 'Grace credits applied'
        },
        is_year_down: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          comment: 'Whether student is year-down'
        },
        promotion_eligible: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          comment: 'Whether eligible for promotion'
        },
        year_down_reason: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Reason for year-down decision'
        },
        recommendations: {
          type: Sequelize.JSONB,
          allowNull: true,
          comment: 'Recommendations for the student'
        },
        next_evaluation_semester: {
          type: Sequelize.INTEGER,
          allowNull: true,
          comment: 'Next semester for evaluation'
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW
        }
      }, { transaction });

      // 5. Create indexes for performance
      
      // ExamPolicy indexes
      await queryInterface.addIndex('exam_policies', ['university_id', 'department_id'], {
        name: 'idx_exam_policies_scope',
        transaction
      });
      
      await queryInterface.addIndex('exam_policies', ['is_active', 'effective_from', 'effective_to'], {
        name: 'idx_exam_policies_active_period',
        transaction
      });

      // Backlog indexes
      await queryInterface.addIndex('backlogs', ['student_id'], {
        name: 'idx_backlogs_student',
        transaction
      });

      await queryInterface.addIndex('backlogs', ['student_id', 'status'], {
        name: 'idx_backlogs_student_status',
        transaction
      });

      await queryInterface.addIndex('backlogs', ['status', 'deadline_semester'], {
        name: 'idx_backlogs_status_deadline',
        transaction
      });

      await queryInterface.addIndex('backlogs', ['subject_id'], {
        name: 'idx_backlogs_subject',
        transaction
      });

      await queryInterface.addIndex('backlogs', ['original_semester', 'current_semester'], {
        name: 'idx_backlogs_semester_range',
        transaction
      });

      // StudentYearStatus indexes
      await queryInterface.addIndex('student_year_statuses', ['student_id'], {
        name: 'idx_student_year_status_student',
        transaction
      });

      await queryInterface.addIndex('student_year_statuses', ['student_id', 'academic_year'], {
        name: 'idx_student_year_status_student_year',
        unique: true,
        transaction
      });

      await queryInterface.addIndex('student_year_statuses', ['academic_year', 'is_year_down'], {
        name: 'idx_student_year_status_year_down',
        transaction
      });

      await queryInterface.addIndex('student_year_statuses', ['evaluation_semester'], {
        name: 'idx_student_year_status_evaluation_semester',
        transaction
      });

      // ExamResult indexes for component fields
      await queryInterface.addIndex('exam_results', ['theory_pass', 'practical_pass', 'termwork_pass'], {
        name: 'idx_exam_results_component_pass',
        transaction
      });

      // 6. Insert default exam policy
      await queryInterface.bulkInsert('exam_policies', [{
        name: 'Default University Policy',
        description: 'Default exam and backlog policy for all universities',
        university_id: null, // Global policy
        department_id: null, // Global policy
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
      }], { transaction });

      await transaction.commit();
      console.log('✅ Backlog system migration completed successfully');

    } catch (error) {
      await transaction.rollback();
      console.error('❌ Error in backlog system migration:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // Drop tables in reverse order
      await queryInterface.dropTable('student_year_statuses', { transaction });
      await queryInterface.dropTable('backlogs', { transaction });
      await queryInterface.dropTable('exam_policies', { transaction });

      // Remove columns from exam_results
      await queryInterface.removeColumn('exam_results', 'theory_marks', { transaction });
      await queryInterface.removeColumn('exam_results', 'practical_marks', { transaction });
      await queryInterface.removeColumn('exam_results', 'termwork_marks', { transaction });
      await queryInterface.removeColumn('exam_results', 'theory_pass', { transaction });
      await queryInterface.removeColumn('exam_results', 'practical_pass', { transaction });
      await queryInterface.removeColumn('exam_results', 'termwork_pass', { transaction });

      await transaction.commit();
      console.log('✅ Backlog system migration rollback completed');

    } catch (error) {
      await transaction.rollback();
      console.error('❌ Error in backlog system migration rollback:', error);
      throw error;
    }
  }
};
