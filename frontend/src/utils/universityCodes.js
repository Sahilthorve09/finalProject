// University codes configuration for user type determination
// This file is prepared for future implementation

export const UNIVERSITY_CODES = {
    // Faculty codes
    FACULTY: {
      'FAC001': 'Faculty Code 001',
      'FAC002': 'Faculty Code 002',
      'FAC003': 'Faculty Code 003',
      'TEACHER': 'Teacher Code',
      'PROF': 'Professor Code'
    },
    
    // Student codes
    STUDENT: {
      'STU001': 'Student Code 001',
      'STU002': 'Student Code 002',
      'STU003': 'Student Code 003',
      'DEMO': 'Demo Student Code',
      'LEARNER': 'Learner Code'
    }
  };
  
  // Function to get user type from university code (for future use)
  export const getUserTypeFromCode = (uniCode) => {
    if (!uniCode) return 'student'; // Default to student
    
    const upperCode = uniCode.toUpperCase().trim();
    
    // Check if it's a faculty code
    if (UNIVERSITY_CODES.FACULTY[upperCode]) {
      return 'faculty';
    }
    
    // Check if it's a student code
    if (UNIVERSITY_CODES.STUDENT[upperCode]) {
      return 'student';
    }
    
    // Default to student for unknown codes
    return 'student';
  };
  
  // Function to validate university code
  export const isValidUniversityCode = (uniCode) => {
    if (!uniCode) return false;
    
    const upperCode = uniCode.toUpperCase().trim();
    
    return (
      UNIVERSITY_CODES.FACULTY[upperCode] || 
      UNIVERSITY_CODES.STUDENT[upperCode]
    );
  };
  
  // Function to get all available codes
  export const getAllCodes = () => {
    return {
      faculty: Object.keys(UNIVERSITY_CODES.FACULTY),
      student: Object.keys(UNIVERSITY_CODES.STUDENT)
    };
  };
  
  // Function to get code description
  export const getCodeDescription = (uniCode) => {
    if (!uniCode) return null;
    
    const upperCode = uniCode.toUpperCase().trim();
    
    return (
      UNIVERSITY_CODES.FACULTY[upperCode] || 
      UNIVERSITY_CODES.STUDENT[upperCode] || 
      null
    );
  };
  