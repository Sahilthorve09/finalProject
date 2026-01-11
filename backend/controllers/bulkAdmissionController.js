const { User, Department, University } = require('../models');
const { Op } = require('sequelize');
const xlsx = require('xlsx');
const path = require('path');

// Financial validation rules and thresholds
const FINANCIAL_RULES = {
  MAX_SCHOLARSHIP_WITHOUT_APPROVAL: 50, // Above 50% needs special approval
  MAX_CUSTOM_FEE_VARIANCE: 0.2, // 20% variance from standard fees
  REQUIRED_APPROVERS: ['admin', 'principal'], // Who can approve high-value scholarships
  SCHOLARSHIP_LIMITS: {
    'Regular': 75,
    'Management': 25, 
    'NRI': 0
  }
};

class BulkAdmissionController {
  
  // Stage 1: File upload and basic parsing
  static async uploadBulkFile(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { type } = req.body; // 'students' or 'faculty'
      if (!['students', 'faculty'].includes(type)) {
        return res.status(400).json({ error: 'Invalid type. Must be students or faculty' });
      }

      const workbook = xlsx.read(req.file.buffer);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawData = xlsx.utils.sheet_to_json(worksheet);

      if (rawData.length === 0) {
        return res.status(400).json({ error: 'File is empty' });
      }

      if (rawData.length > 1000) {
        return res.status(400).json({ error: 'Maximum 1000 records per upload' });
      }

      // Basic validation and normalization
      const { validRows, invalidRows, summary } = await this.validateAndNormalize(rawData, type);
      
      // Create upload session for tracking
      const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Store in temporary cache/database for review
      await this.storeUploadSession(uploadId, {
        type,
        validRows,
        invalidRows,
        summary,
        uploadedBy: req.user.id,
        uploadedAt: new Date(),
        status: 'pending_review'
      });

      res.json({
        uploadId,
        summary: {
          total: rawData.length,
          valid: validRows.length,
          invalid: invalidRows.length,
          requiresFinancialApproval: summary.requiresFinancialApproval,
          totalScholarshipValue: summary.totalScholarshipValue,
          customFeesCount: summary.customFeesCount
        },
        invalidRows: invalidRows.slice(0, 50), // Show first 50 errors
        financialWarnings: summary.financialWarnings
      });

    } catch (error) {
      console.error('Bulk upload error:', error);
      res.status(500).json({ error: 'File processing failed' });
    }
  }

  // Stage 2: Detailed validation with financial rules
  static async validateAndNormalize(rawData, type) {
    const validRows = [];
    const invalidRows = [];
    const financialWarnings = [];
    let totalScholarshipValue = 0;
    let customFeesCount = 0;
    let requiresFinancialApproval = false;

    // Get departments and universities for validation
    const departments = await Department.findAll({ include: [{ model: University, as: 'university' }] });
    const deptMap = new Map();
    departments.forEach(dept => {
      deptMap.set(`${dept.university.code}_${dept.code}`, dept);
      deptMap.set(`${dept.university.name}_${dept.name}`, dept);
    });

    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      const errors = [];
      const warnings = [];
      
      try {
        // Basic field validation
        const normalizedRow = await this.validateBasicFields(row, errors, type);
        
        if (type === 'students') {
          // Department and fee validation
          const deptValidation = await this.validateDepartmentAndFees(normalizedRow, errors, warnings, deptMap);
          
          // Critical financial validation
          const financialValidation = await this.validateFinancialData(normalizedRow, errors, warnings, deptValidation.department);
          
          totalScholarshipValue += financialValidation.scholarshipAmount || 0;
          
          if (financialValidation.requiresApproval) {
            requiresFinancialApproval = true;
          }
          
          if (financialValidation.hasCustomFees) {
            customFeesCount++;
          }
          
          financialWarnings.push(...warnings);
        }

        if (errors.length === 0) {
          validRows.push({ ...normalizedRow, rowIndex: i + 1 });
        } else {
          invalidRows.push({ 
            rowIndex: i + 1, 
            data: row, 
            errors, 
            warnings 
          });
        }

      } catch (error) {
        invalidRows.push({
          rowIndex: i + 1,
          data: row,
          errors: [`Processing error: ${error.message}`]
        });
      }
    }

    return {
      validRows,
      invalidRows,
      summary: {
        requiresFinancialApproval,
        totalScholarshipValue,
        customFeesCount,
        financialWarnings
      }
    };
  }

  // Financial data validation - CRITICAL SECTION
  static async validateFinancialData(row, errors, warnings, department) {
    let requiresApproval = false;
    let scholarshipAmount = 0;
    let hasCustomFees = false;

    // Scholarship validation
    const scholarship = parseInt(row.scholarship || 0);
    if (![0, 25, 50, 75, 100].includes(scholarship)) {
      errors.push('Scholarship must be 0, 25, 50, 75, or 100');
    }

    // Check admission type limits
    const admissionType = row.admissionType || 'Regular';
    const maxAllowedScholarship = FINANCIAL_RULES.SCHOLARSHIP_LIMITS[admissionType] || 0;
    
    if (scholarship > maxAllowedScholarship) {
      errors.push(`${admissionType} admission cannot have scholarship > ${maxAllowedScholarship}%`);
    }

    // High scholarship validation
    if (scholarship > FINANCIAL_RULES.MAX_SCHOLARSHIP_WITHOUT_APPROVAL) {
      requiresApproval = true;
      warnings.push('High scholarship requires financial approval');
      
      if (!row.feeWaiverReason || row.feeWaiverReason.trim().length < 10) {
        errors.push('Fee waiver reason required for scholarship > 50% (minimum 10 characters)');
      }
    }

    // Custom fees validation
    if (row.customFees) {
      hasCustomFees = true;
      const customFees = parseFloat(row.customFees);
      const standardFees = department?.annualFees || 100000;
      
      if (isNaN(customFees) || customFees < 0) {
        errors.push('Custom fees must be a valid positive number');
      } else {
        const variance = Math.abs(customFees - standardFees) / standardFees;
        if (variance > FINANCIAL_RULES.MAX_CUSTOM_FEE_VARIANCE) {
          requiresApproval = true;
          warnings.push(`Custom fees vary ${(variance * 100).toFixed(1)}% from standard (₹${standardFees})`);
        }
        
        if (!row.feeWaiverReason) {
          errors.push('Fee waiver reason required when using custom fees');
        }
      }
    }

    // Calculate actual scholarship amount for reporting
    const baseFees = parseFloat(row.customFees) || department?.annualFees || 100000;
    scholarshipAmount = (baseFees * scholarship) / 100;

    return {
      requiresApproval,
      scholarshipAmount,
      hasCustomFees,
      calculatedFees: {
        baseFees,
        scholarshipAmount,
        payableFees: baseFees - scholarshipAmount
      }
    };
  }

  // Stage 3: Financial approval workflow
  static async requestFinancialApproval(req, res) {
    try {
      const { uploadId } = req.params;
      const session = await this.getUploadSession(uploadId);
      
      if (!session || session.uploadedBy !== req.user.id) {
        return res.status(404).json({ error: 'Upload session not found' });
      }

      if (!session.summary.requiresFinancialApproval) {
        return res.status(400).json({ error: 'This upload does not require financial approval' });
      }

      // Create approval request
      const approvalRequest = {
        uploadId,
        requestedBy: req.user.id,
        requestedAt: new Date(),
        status: 'pending_approval',
        summary: session.summary,
        approvers: [], // To be filled by authorized personnel
        comments: req.body.comments || ''
      };

      await this.storeApprovalRequest(uploadId, approvalRequest);

      // Notify financial approvers (email/notification)
      await this.notifyFinancialApprovers(approvalRequest);

      res.json({
        message: 'Financial approval requested',
        approvalId: uploadId,
        estimatedScholarshipValue: session.summary.totalScholarshipValue
      });

    } catch (error) {
      console.error('Financial approval request error:', error);
      res.status(500).json({ error: 'Approval request failed' });
    }
  }

  // Stage 4: Final import after approval
  static async executeImport(req, res) {
    try {
      const { uploadId } = req.params;
      const session = await this.getUploadSession(uploadId);
      
      // Check approval status if required
      if (session.summary.requiresFinancialApproval) {
        const approval = await this.getApprovalStatus(uploadId);
        if (approval.status !== 'approved') {
          return res.status(403).json({ error: 'Financial approval required before import' });
        }
      }

      const result = await this.performBulkImport(session.validRows, session.type);
      
      // Log the import for audit
      await this.logImportAudit({
        uploadId,
        importedBy: req.user.id,
        importedAt: new Date(),
        recordsImported: result.success.length,
        recordsFailed: result.failed.length,
        totalScholarshipValue: session.summary.totalScholarshipValue
      });

      res.json({
        success: true,
        imported: result.success.length,
        failed: result.failed.length,
        totalScholarshipGranted: session.summary.totalScholarshipValue,
        auditId: `audit_${uploadId}`
      });

    } catch (error) {
      console.error('Import execution error:', error);
      res.status(500).json({ error: 'Import failed' });
    }
  }

  // Utility methods would be implemented here...
  static async validateBasicFields(row, errors, type) {
    // Implementation for basic field validation
    const normalized = {};
    
    // Required fields validation
    if (!row.firstName || row.firstName.trim().length < 2) {
      errors.push('First name is required (minimum 2 characters)');
    } else {
      normalized.firstName = row.firstName.trim();
    }
    
    // Continue for other fields...
    return normalized;
  }

  static async storeUploadSession(uploadId, data) {
    // Store in Redis or temporary database table
    // Implementation depends on your caching strategy
  }

  static async getUploadSession(uploadId) {
    // Retrieve upload session
  }

  // Additional utility methods...
}

module.exports = BulkAdmissionController;
