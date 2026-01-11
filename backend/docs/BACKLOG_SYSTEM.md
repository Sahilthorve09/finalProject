# University Backlog Management System

## Overview

The University Backlog Management System is a comprehensive solution for tracking student exam performance, managing backlogs, calculating year-down status, and determining exam eligibility. This system integrates seamlessly with the existing university management platform.

## Features

### 🎯 Core Features
- **Component-wise Result Tracking**: Track theory, practical, and termwork results separately
- **Automatic Backlog Creation**: Generate backlogs when students fail components
- **Year-down Calculation**: Evaluate students for year-down based on credit requirements
- **Exam Eligibility**: Determine which subjects/backlogs a student can attempt
- **Policy Management**: Flexible exam policies at university/department levels
- **Fee Calculation**: Automatic exam fee calculation based on selections

### 📊 Analytics & Reporting
- Student progress summaries
- Department-wise backlog statistics
- Year-down reports
- Approaching deadline alerts
- Historical performance tracking

## System Architecture

### Models

#### 1. ExamPolicy
Defines examination rules and policies for universities/departments.

```javascript
{
  id: Integer,
  universityId: Integer (nullable),
  departmentId: Integer (nullable), 
  name: String,
  description: Text,
  maxBacklogAttempts: Integer,
  backlogDeadlineSemesters: Integer,
  yearDownCreditThreshold: Decimal,
  yearDownGraceCredits: Decimal,
  backlogExamFeePerSubject: Decimal,
  regularExamFee: Decimal,
  theoryPassMarks: Decimal,
  practicalPassMarks: Decimal,
  termworkPassMarks: Decimal,
  isActive: Boolean,
  effectiveFrom: Date,
  effectiveTo: Date
}
```

#### 2. Backlog
Tracks individual student backlogs for failed components.

```javascript
{
  id: Integer,
  studentId: Integer,
  subjectId: Integer,
  originalSemester: Integer,
  currentSemester: Integer,
  failedComponents: JSONB, // ['theory', 'practical', 'termwork']
  creditsLost: Decimal,
  attemptsCount: Integer,
  maxAttempts: Integer,
  deadlineSemester: Integer,
  status: ENUM('ACTIVE', 'CLEARED', 'DEADLINE_MISSED'),
  isDeadlineMissed: Boolean,
  lastAttemptSemester: Integer,
  lastAttemptResult: JSONB,
  clearedAt: Date
}
```

#### 3. StudentYearStatus
Evaluates year progression and year-down status.

```javascript
{
  id: Integer,
  studentId: Integer,
  academicYear: Integer,
  evaluationSemester: Integer,
  totalCreditsRequired: Decimal,
  creditsEarned: Decimal,
  creditPercentage: Decimal,
  backlogCount: Integer,
  yearDownThreshold: Decimal,
  graceCredits: Decimal,
  isYearDown: Boolean,
  promotionEligible: Boolean,
  yearDownReason: Text,
  recommendations: JSONB,
  nextEvaluationSemester: Integer
}
```

#### 4. Enhanced ExamResult
Extended with component-wise tracking.

```javascript
// New fields added:
{
  theoryMarks: Decimal,
  practicalMarks: Decimal, 
  termworkMarks: Decimal,
  theoryPass: Boolean,
  practicalPass: Boolean,
  termworkPass: Boolean
}
```

### Services

#### BacklogService
Handles core backlog processing logic:
- `processExamResult()`: Process results and create/update backlogs
- `calculateBacklogSummary()`: Get student backlog overview
- `checkDeadlineMissed()`: Mark expired backlogs
- `getBacklogStatistics()`: Generate analytics

#### YearEvaluationService  
Manages year progression evaluation:
- `evaluateYearStatus()`: Calculate year progression
- `checkYearDown()`: Determine year-down status
- `bulkEvaluateYear()`: Process multiple students
- `getPromotionEligibility()`: Check promotion readiness

#### ExamEligibilityService
Determines exam participation eligibility:
- `getEligibleSubjects()`: Get regular subjects for semester
- `getEligibleBacklogs()`: Get clearable backlogs
- `calculateExamFees()`: Compute total fees
- `validateFormSelection()`: Verify student selections

## API Endpoints

### Base URL: `/api/backlogs`

All endpoints require authentication. Access levels:
- **Student**: Own data only
- **Faculty**: Process results, view student data
- **Admin**: Full system access

### Exam Eligibility

```http
GET /api/backlogs/eligibility/:studentId/:semester
```
Get eligible subjects and backlogs for a semester.

```http 
GET /api/backlogs/form-data/:studentId/:semester
```
Complete exam form data with fees.

```http
POST /api/backlogs/validate-form/:studentId/:semester
```
Validate student's exam selections.

### Result Processing

```http
POST /api/backlogs/process-result
```
Process single exam result (Faculty/Admin).

```http
POST /api/backlogs/bulk-process-results  
```
Bulk process multiple results (Admin only).

### Backlog Management

```http
GET /api/backlogs/student/:studentId/summary
```
Student's backlog overview.

```http
GET /api/backlogs/student/:studentId/approaching-deadline/:currentSemester
```
Backlogs nearing deadline.

```http
POST /api/backlogs/student/:studentId/check-deadline-missed/:currentSemester
```
Check and mark expired backlogs (Faculty/Admin).

### Year Evaluation

```http
POST /api/backlogs/evaluate-year
```
Evaluate student's year status (Faculty/Admin).

```http
GET /api/backlogs/student/:studentId/promotion-eligibility/:academicYear
```
Check promotion eligibility.

```http
POST /api/backlogs/simulate-year-evaluation
```
What-if analysis for year progression.

### Admin Reports

```http
GET /api/backlogs/reports/year-down
```
Year-down students report (Faculty/Admin).

```http
GET /api/backlogs/statistics
```
System-wide backlog statistics (Faculty/Admin).

### Utilities

```http
GET /api/backlogs/student/:studentId/dashboard
```
Comprehensive student dashboard data.

```http
GET /api/backlogs/health
```
System health check.

## Setup Instructions

### 1. Install Dependencies
```bash
# Navigate to backend directory
cd backend

# Install required packages (if not already installed)
npm install
```

### 2. Run Setup Script
```bash
# Run the complete setup
node scripts/setup-backlog-system.js

# Or run specific commands
node scripts/setup-backlog-system.js setup
node scripts/setup-backlog-system.js verify
node scripts/setup-backlog-system.js rollback
```

### 3. Manual Setup (Alternative)
```bash
# Run migration
npx sequelize-cli db:migrate --migrations-path migrations --config config/config.json

# Run seeder  
npx sequelize-cli db:seed --seed seeders/exam-policies.js --config config/config.json
```

### 4. Verify Setup
```bash
# Check system health
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/backlogs/health
```

## Configuration

### Exam Policies
Policies can be configured at three levels:

1. **Global** (`universityId: null, departmentId: null`)
2. **University-specific** (`universityId: X, departmentId: null`)  
3. **Department-specific** (`universityId: X, departmentId: Y`)

The system uses the most specific applicable policy.

### Policy Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `maxBacklogAttempts` | Maximum attempts per backlog | 3 |
| `backlogDeadlineSemesters` | Deadline in semesters | 4 |
| `yearDownCreditThreshold` | Credit % threshold | 0.50 |
| `yearDownGraceCredits` | Grace credits allowed | 5.00 |
| `backlogExamFeePerSubject` | Fee per backlog | ₹500 |
| `regularExamFee` | Regular semester fee | ₹1500 |
| `theoryPassMarks` | Theory pass marks | 40 |
| `practicalPassMarks` | Practical pass marks | 40 |
| `termworkPassMarks` | Termwork pass marks | 40 |

## Usage Examples

### 1. Check Student Eligibility

```javascript
// GET /api/backlogs/eligibility/123/4
{
  "success": true,
  "data": {
    "eligibleSubjects": [
      {
        "id": 15,
        "name": "Data Structures",
        "code": "CS201", 
        "semester": 4,
        "credits": 4.0
      }
    ],
    "eligibleBacklogs": [
      {
        "id": 5,
        "subject": "Programming Fundamentals",
        "failedComponents": ["theory"],
        "attemptsRemaining": 2,
        "deadlineSemester": 6
      }
    ],
    "totalFees": 2000.00,
    "breakdown": {
      "regularFee": 1500.00,
      "backlogFee": 500.00
    }
  }
}
```

### 2. Process Exam Result

```javascript
// POST /api/backlogs/process-result
{
  "resultData": {
    "studentId": 123,
    "subjectId": 15,
    "examResultId": 456
  },
  "currentSemester": 4
}

// Response
{
  "success": true,
  "message": "Result processed successfully",
  "data": {
    "backlogCreated": false,
    "backlogCleared": true,
    "creditsEarned": 4.0,
    "nextActions": ["Continue with regular progression"]
  }
}
```

### 3. Get Student Dashboard

```javascript
// GET /api/backlogs/student/123/dashboard
{
  "success": true,
  "data": {
    "student": {
      "id": 123,
      "name": "John Doe",
      "year": 2,
      "currentSemester": 4
    },
    "yearStatus": {
      "creditPercentage": 75.5,
      "isYearDown": false,
      "promotionEligible": true
    },
    "backlogSummary": {
      "activeCount": 2,
      "nearDeadline": 1,
      "totalCreditsLost": 8.0
    },
    "upcomingExams": {
      "eligibleSubjects": 6,
      "eligibleBacklogs": 2,
      "totalFees": 2500.00
    }
  }
}
```

## Business Logic

### Backlog Creation
1. **Result Processing**: When exam results are entered
2. **Component Analysis**: Check each component (theory/practical/termwork) 
3. **Pass/Fail Determination**: Compare marks against policy thresholds
4. **Credit Calculation**: Calculate credits lost per failed component
5. **Backlog Generation**: Create backlog record for failed components
6. **Attempt Tracking**: Track attempts and set deadlines

### Year-down Evaluation
1. **Credit Assessment**: Calculate total earned vs required credits
2. **Threshold Comparison**: Compare against policy thresholds  
3. **Grace Application**: Apply grace credits if available
4. **Status Determination**: Decide year-down or promotion
5. **Recommendation Generation**: Provide guidance for students

### Exam Eligibility
1. **Regular Subjects**: Get subjects for current semester
2. **Backlog Analysis**: Find clearable backlogs within attempts/deadline
3. **Policy Validation**: Check against university/department policies
4. **Fee Calculation**: Compute total examination fees
5. **Form Generation**: Create exam application form

## Database Indexes

Performance-optimized indexes are created for:

```sql
-- Backlog queries
CREATE INDEX idx_backlogs_student ON backlogs(student_id);
CREATE INDEX idx_backlogs_student_status ON backlogs(student_id, status);
CREATE INDEX idx_backlogs_status_deadline ON backlogs(status, deadline_semester);

-- Year status queries  
CREATE INDEX idx_student_year_status_student_year ON student_year_statuses(student_id, academic_year);
CREATE INDEX idx_student_year_status_year_down ON student_year_statuses(academic_year, is_year_down);

-- Policy lookups
CREATE INDEX idx_exam_policies_scope ON exam_policies(university_id, department_id);
CREATE INDEX idx_exam_policies_active_period ON exam_policies(is_active, effective_from, effective_to);
```

## Security Considerations

- **Authentication Required**: All endpoints require valid JWT tokens
- **Authorization Checks**: Role-based access control implemented
- **Data Privacy**: Students can only access their own data
- **Audit Trail**: All changes logged with user information
- **Input Validation**: Comprehensive validation on all inputs
- **SQL Injection Prevention**: Parameterized queries used throughout

## Monitoring & Alerting

### Health Checks
- Database connectivity
- Policy configuration validity
- System performance metrics

### Alerts
- Students approaching backlog deadlines
- High year-down rates in departments
- System performance degradation
- Policy expiration warnings

## Troubleshooting

### Common Issues

#### 1. Migration Failures
```bash
# Check database connection
node -e "require('./models').sequelize.authenticate().then(() => console.log('OK'))"

# Rollback and retry
node scripts/setup-backlog-system.js rollback
node scripts/setup-backlog-system.js setup
```

#### 2. Policy Not Found
```bash
# Verify policies exist
node scripts/setup-backlog-system.js verify

# Re-run seeder
npx sequelize-cli db:seed --seed seeders/exam-policies.js
```

#### 3. Performance Issues
```bash
# Check indexes
psql -d database_name -c "\d+ backlogs"

# Analyze queries
EXPLAIN ANALYZE SELECT * FROM backlogs WHERE student_id = 123;
```

## Future Enhancements

### Planned Features
- **SMS/Email Notifications**: Deadline reminders
- **Mobile App Integration**: Student mobile access
- **Advanced Analytics**: Predictive modeling
- **Batch Processing**: Large-scale result imports
- **Integration APIs**: Third-party system connectivity

### Scalability Considerations
- **Horizontal Scaling**: Multi-instance deployment
- **Caching Layer**: Redis integration for performance
- **Background Jobs**: Async processing for bulk operations
- **Data Archiving**: Historical data management

## Support

For technical support or questions:
- **Documentation**: Check this README and inline code comments
- **Health Check**: Use `/api/backlogs/health` endpoint
- **Verification**: Run `node scripts/setup-backlog-system.js verify`
- **Logs**: Check application logs for detailed error information

## Contributing

When contributing to the backlog system:
1. Follow existing code patterns and conventions
2. Add comprehensive tests for new features
3. Update documentation for any changes
4. Ensure backward compatibility
5. Test with various policy configurations

---

*Last updated: January 2025*
