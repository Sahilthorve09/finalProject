const { BonafideCertificate, User, Notification } = require('../models');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class BonafideService {
  // Generate a unique certificate number
  static generateCertificateNumber() {
    const currentYear = new Date().getFullYear();
    const randomNum = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    return `ALRD/${currentYear}/BC/${randomNum}`;
  }

  // Get current academic year
  static getCurrentAcademicYear() {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // JavaScript months are 0-indexed
    
    // Assuming academic year starts in June (month 6)
    if (currentMonth >= 6) {
      return `${currentYear}-${currentYear + 1}`;
    } else {
      return `${currentYear - 1}-${currentYear}`;
    }
  }

  // Get current financial year
  static getCurrentFinancialYear() {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;
    
    // Assuming financial year starts in April (month 4)
    if (currentMonth >= 4) {
      return `${currentYear}-${currentYear + 1}`;
    } else {
      return `${currentYear - 1}-${currentYear}`;
    }
  }

  // Generate bonafide certificate for a student
  static async generateCertificate(studentId, requestId = null, purpose = 'General Purpose') {
    try {
      // Fetch student details
      const student = await User.findByPk(studentId);
      if (!student) {
        throw new Error('Student not found');
      }

      // Create certificate number
      const certificateNumber = this.generateCertificateNumber();
      
      // Prepare certificate data
      const academicYear = this.getCurrentAcademicYear();
      const financialYear = this.getCurrentFinancialYear();
      
      // Determine class and course based on student data
      const className = student.year ? `Year ${student.year}` : 'Current Year';
      const course = student.department || 'General Course';

      // Create certificate record
      const certificateData = {
        studentName: `${student.firstName} ${student.lastName}`,
        fatherName: '', // This could be added to user model if needed
        rollNumber: student.rollNumber || student.studentId,
        admissionNumber: student.studentId,
        class: className,
        course: course,
        academicYear: academicYear,
        financialYear: financialYear,
        issueDate: new Date().toLocaleDateString('en-IN'),
        certificateNumber: certificateNumber,
        institutionName: 'Alard University',
        purpose: purpose
      };

      const certificate = await BonafideCertificate.create({
        studentId: studentId,
        certificateNumber: certificateNumber,
        requestId: requestId,
        status: 'generated',
        purpose: purpose,
        issueDate: new Date(),
        academicYear: academicYear,
        financialYear: financialYear,
        class: className,
        course: course,
        certificateData: certificateData,
        issuedBy: null, // Will be set when an admin approves/downloads
        isActive: true
      });

      return certificate;
    } catch (error) {
      console.error('Error generating certificate:', error);
      throw error;
    }
  }

  // Generate PDF certificate
  static async generateCertificatePDF(certificateId) {
    try {
      const certificate = await BonafideCertificate.findByPk(certificateId, {
        include: [
          {
            model: User,
            as: 'student',
            attributes: ['firstName', 'lastName', 'rollNumber', 'studentId', 'department', 'year']
          }
        ]
      });

      if (!certificate) {
        throw new Error('Certificate not found');
      }

      const data = certificate.certificateData;
      
      // Create certificates directory if it doesn't exist
      const certificateDir = path.join(__dirname, '../certificates');
      if (!fs.existsSync(certificateDir)) {
        fs.mkdirSync(certificateDir, { recursive: true });
      }

      const sanitizedCertNumber = certificate.certificateNumber.replace(/[/\\:*?"<>|]/g, '_');
      const filePath = path.join(certificateDir, `bonafide_${sanitizedCertNumber}.pdf`);
      
      console.log('Generating PDF at path:', filePath);

      return new Promise((resolve, reject) => {
        try {
          // Create PDF document
          const doc = new PDFDocument({
            size: 'A4',
            margin: 50,
            bufferPages: true
          });

          const stream = fs.createWriteStream(filePath);
          doc.pipe(stream);

          // Header
          doc.fontSize(20).font('Helvetica-Bold').text('BONAFIDE CERTIFICATE FROM THE HEAD OF INSTITUTION/SCHOOL', {
            align: 'center',
            underline: true
          });

          doc.moveDown(2);

          // Main content
          doc.fontSize(14).font('Helvetica');
          
          // Certificate text with blanks filled
          const certificateText = `This is to certify that Mr./Miss. ${data.studentName} S/o or D/o of Mr./Mrs. ${data.fatherName || '__________'} bearing roll no ${data.rollNumber} and admission no ${data.admissionNumber} is a bonafide student of this school/college/institute and studied in Class ${data.class} during the financial year ${data.financialYear} studying ${data.course} course for the academic year ${data.academicYear}.`;
          
          doc.text(certificateText, {
            align: 'justify',
            lineGap: 5
          });

          doc.moveDown(3);

          // Date and place
          doc.text(`Dated: ${data.issueDate}`, { align: 'left' });
          doc.text('Place: Pune', { align: 'left' });

          doc.moveDown(2);

          // Signature section
          doc.text('Signature Head of the', { align: 'right' });
          doc.text('Institution/School', { align: 'right' });
          doc.text('(with Stamp and Seal)', { align: 'right' });

          doc.moveDown(2);

          // Certificate number at bottom
          doc.fontSize(10).text(`Certificate No: ${certificate.certificateNumber}`, { align: 'left' });
          doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')} ${new Date().toLocaleTimeString('en-IN')}`, { align: 'left' });

          // Handle stream events
          stream.on('finish', () => {
            console.log('PDF stream finished, file saved at:', filePath);
            resolve(filePath);
          });

          stream.on('error', (err) => {
            console.error('Stream error:', err);
            reject(err);
          });

          doc.on('error', (err) => {
            console.error('PDF doc error:', err);
            reject(err);
          });

          // Finalize the PDF and end the stream
          doc.end();
          
        } catch (err) {
          reject(err);
        }
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw error;
    }
  }

  // Check if a query is a bonafide request
  static isBonafideRequest(title, message) {
    const bonafideKeywords = [
      'bonafide', 'bona fide', 'certificate', 'bonafied', 'bonified',
      'character certificate', 'conduct certificate', 'student certificate'
    ];

    const searchText = `${title} ${message}`.toLowerCase();
    return bonafideKeywords.some(keyword => searchText.includes(keyword));
  }

  // Auto-generate certificate for bonafide requests
  static async handleBonafideRequest(notificationId) {
    try {
      const notification = await Notification.findByPk(notificationId, {
        include: [
          {
            model: User,
            as: 'sender',
            attributes: ['id', 'firstName', 'lastName', 'rollNumber', 'studentId', 'department', 'year']
          }
        ]
      });

      if (!notification) {
        throw new Error('Notification not found');
      }

      // Check if it's a bonafide request
      const isBonafide = this.isBonafideRequest(notification.title, notification.message);
      
      if (isBonafide && notification.sender) {
        // Generate certificate
        const certificate = await this.generateCertificate(
          notification.senderId,
          notificationId,
          'Student Bonafide Certificate'
        );

        // Update the notification with certificate info
        await notification.update({
          actionUrl: `/api/bonafide/${certificate.id}/download`,
          actionText: 'Download Certificate'
        });

        return certificate;
      }

      return null;
    } catch (error) {
      console.error('Error handling bonafide request:', error);
      throw error;
    }
  }
}

module.exports = BonafideService;
