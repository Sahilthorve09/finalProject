const xlsx = require('xlsx');
const path = require('path');

class ExcelTemplateGenerator {
  
  static generateStudentTemplate() {
    // Create workbook
    const wb = xlsx.utils.book_new();
    
    // Instructions sheet
    const instructions = [
      ['BULK STUDENT ADMISSION - INSTRUCTIONS'],
      [''],
      ['IMPORTANT: This template contains financial data. Double-check all entries.'],
      ['Wrong scholarship/fee data can cause significant financial loss.'],
      [''],
      ['REQUIRED FIELDS:'],
      ['firstName - Student first name (2-50 characters)'],
      ['lastName - Student last name (2-50 characters)'],  
      ['personalEmail - Student personal email (valid email format)'],
      ['phone - 10-digit mobile number'],
      ['dateOfBirth - Format: YYYY-MM-DD (e.g., 2003-05-15)'],
      ['gender - Male/Female/Other'],
      ['universityCode - Use codes from Universities sheet'],
      ['departmentCode - Use codes from Departments sheet'],
      ['year - Academic year: 1, 2, 3, or 4'],
      ['semester - Current semester: 1-8'],
      ['scholarship - Scholarship percentage: 0, 25, 50, 75, 100'],
      [''],
      ['FINANCIAL FIELDS (SENSITIVE):'],
      ['customFees - Leave blank to use standard department fees'],
      ['feeWaiverReason - REQUIRED if scholarship > 50% or customFees used'],
      ['admissionType - Regular/Management/NRI (affects fee limits)'],
      [''],
      ['VALIDATION RULES:'],
      ['• Regular admission: Max 75% scholarship'],
      ['• Management admission: Max 25% scholarship'],  
      ['• NRI admission: No scholarship allowed'],
      ['• Scholarship > 50% requires financial approval'],
      ['• Custom fees > 20% variance requires approval'],
      [''],
      ['APPROVAL PROCESS:'],
      ['• Uploads with high scholarships need Principal/Admin approval'],
      ['• System will calculate total financial impact'],
      ['• All imports are logged for audit'],
      [''],
      ['SAMPLE DATA:'],
      ['See Template sheet for examples with different scenarios']
    ];
    
    const instructionSheet = xlsx.utils.aoa_to_sheet(instructions);
    xlsx.utils.book_append_sheet(wb, instructionSheet, 'Instructions');
    
    // Template sheet with sample data and validations
    const templateData = [
      // Headers
      ['firstName', 'lastName', 'personalEmail', 'phone', 'dateOfBirth', 'gender', 'universityCode', 'departmentCode', 'year', 'semester', 'scholarship', 'customFees', 'feeWaiverReason', 'admissionType', 'address', 'parentNumber'],
      
      // Sample data with different financial scenarios
      ['Rahul', 'Sharma', 'rahul.sharma@gmail.com', '9876543210', '2003-05-15', 'Male', 'ALU', 'CSE', '1', '1', '25', '', 'Merit based scholarship', 'Regular', '123 Main St, Mumbai', '9876543211'],
      ['Priya', 'Patel', 'priya.patel@gmail.com', '9876543212', '2002-08-22', 'Female', 'ALU', 'ECE', '2', '3', '50', '', 'Academic excellence', 'Regular', '456 Oak Ave, Pune', '9876543213'],
      ['Arjun', 'Singh', 'arjun.singh@gmail.com', '9876543214', '2001-12-10', 'Male', 'ALU', 'CSE', '3', '5', '75', '', 'Sports quota - state level player', 'Regular', '789 Pine St, Delhi', '9876543215'],
      ['Anita', 'Gupta', 'anita.gupta@gmail.com', '9876543216', '2003-03-18', 'Female', 'ALU', 'ME', '1', '1', '0', '95000', 'Special fee structure for industry collaboration', 'Management', '321 Cedar Rd, Bangalore', '9876543217']
    ];
    
    const templateSheet = xlsx.utils.aoa_to_sheet(templateData);
    
    // Add data validations for critical fields
    templateSheet['!dataValidation'] = {
      // Gender validation
      'F2:F1000': {
        type: 'list',
        allowBlank: false,
        formula1: 'Male,Female,Other'
      },
      // Year validation
      'I2:I1000': {
        type: 'list',
        allowBlank: false,
        formula1: '1,2,3,4'
      },
      // Semester validation
      'J2:J1000': {
        type: 'list', 
        allowBlank: false,
        formula1: '1,2,3,4,5,6,7,8'
      },
      // Scholarship validation
      'K2:K1000': {
        type: 'list',
        allowBlank: false,
        formula1: '0,25,50,75,100'
      },
      // Admission type validation
      'N2:N1000': {
        type: 'list',
        allowBlank: false,
        formula1: 'Regular,Management,NRI'
      }
    };
    
    // Add conditional formatting for high-risk entries
    templateSheet['!conditionalFormatting'] = [
      {
        sqref: 'K2:K1000', // Scholarship column
        rules: [
          {
            type: 'cellIs',
            operator: 'greaterThan',
            formula: '50',
            style: { fill: { fgColor: { rgb: 'FFFF00' } } } // Yellow background
          },
          {
            type: 'cellIs', 
            operator: 'equal',
            formula: '100',
            style: { fill: { fgColor: { rgb: 'FF0000' } } } // Red background
          }
        ]
      }
    ];
    
    xlsx.utils.book_append_sheet(wb, templateSheet, 'Template');
    
    // Universities reference sheet
    const universitiesData = [
      ['Code', 'Name', 'Location'],
      ['ALU', 'Alard University', 'Pune'],
      ['XYZ', 'XYZ University', 'Mumbai']
    ];
    const universitiesSheet = xlsx.utils.aoa_to_sheet(universitiesData);
    xlsx.utils.book_append_sheet(wb, universitiesSheet, 'Universities');
    
    // Departments reference sheet with fee structure
    const departmentsData = [
      ['Code', 'Name', 'University', 'Annual Fees (₹)', 'Description'],
      ['CSE', 'Computer Science Engineering', 'ALU', '180000', '4-year B.Tech program'],
      ['ECE', 'Electronics & Communication', 'ALU', '170000', '4-year B.Tech program'],
      ['ME', 'Mechanical Engineering', 'ALU', '158000', '4-year B.Tech program'],
      ['CE', 'Civil Engineering', 'ALU', '160000', '4-year B.Tech program'],
      ['CSF', 'Cyber Security & Forensics', 'ALU', '185000', '4-year B.Tech program'],
      ['AIDS', 'AI & Data Science', 'ALU', '190000', '4-year B.Tech program']
    ];
    const departmentsSheet = xlsx.utils.aoa_to_sheet(departmentsData);
    xlsx.utils.book_append_sheet(wb, departmentsSheet, 'Departments');
    
    // Financial validation sheet
    const validationData = [
      ['FINANCIAL VALIDATION RULES'],
      [''],
      ['Admission Type', 'Max Scholarship (%)', 'Notes'],
      ['Regular', '75', 'Merit-based, sports, academic excellence'],
      ['Management', '25', 'Limited scholarship eligibility'],
      ['NRI', '0', 'No scholarship applicable'],
      [''],
      ['Risk Levels:'],
      ['• Green: Scholarship 0-25%'],
      ['• Yellow: Scholarship 26-50%'],
      ['• Orange: Scholarship 51-75% (Requires Approval)'],
      ['• Red: Scholarship 76-100% (Requires Principal Approval)'],
      [''],
      ['Custom Fees:'],
      ['• Must not vary more than 20% from standard'],
      ['• Requires detailed justification'],
      ['• Subject to financial approval'],
      [''],
      ['Total Impact Calculation:'],
      ['Scholarship Value = (Base Fees × Scholarship %) × Number of Students'],
      ['High impact uploads (>₹10 lakhs) require dual approval']
    ];
    const validationSheet = xlsx.utils.aoa_to_sheet(validationData);
    xlsx.utils.book_append_sheet(wb, validationSheet, 'Financial Rules');
    
    return wb;
  }
  
  static generateFacultyTemplate() {
    const wb = xlsx.utils.book_new();
    
    // Faculty template (simpler, no financial complexity)
    const facultyData = [
      ['firstName', 'lastName', 'email', 'phone', 'facultyRole', 'universityCode', 'departmentCode', 'employeeId', 'dateOfBirth', 'gender', 'address'],
      ['Dr. John', 'Smith', 'john.smith@university.edu', '9876543210', 'faculty', 'ALU', 'CSE', 'CSE-24-001', '1980-01-15', 'Male', '123 Faculty Housing'],
      ['Prof. Sarah', 'Johnson', 'sarah.johnson@university.edu', '9876543211', 'hod', 'ALU', 'ECE', 'ECE-24-HOD', '1975-05-20', 'Female', '456 Faculty Colony']
    ];
    
    const facultySheet = xlsx.utils.aoa_to_sheet(facultyData);
    
    // Add validations
    facultySheet['!dataValidation'] = {
      'E2:E1000': { // Faculty role
        type: 'list',
        allowBlank: false,
        formula1: 'principal,hod,faculty'
      },
      'J2:J1000': { // Gender
        type: 'list',
        allowBlank: false,
        formula1: 'Male,Female,Other'
      }
    };
    
    xlsx.utils.book_append_sheet(wb, facultySheet, 'Faculty Template');
    
    return wb;
  }
  
  static async generateAndSave(type, outputPath) {
    const wb = type === 'students' 
      ? this.generateStudentTemplate()
      : this.generateFacultyTemplate();
      
    xlsx.writeFile(wb, outputPath);
    return outputPath;
  }
}

module.exports = ExcelTemplateGenerator;
