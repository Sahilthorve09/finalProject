const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');
const { BonafideCertificate } = require('../models');

class BonafideCleanupService {
    constructor() {
        this.RETENTION_DAYS = 3;
        this.certificatesDir = path.join(__dirname, '../certificates');
    }

    /**
     * Clean up bonafide certificates older than the retention period
     * @returns {Object} Cleanup statistics
     */
    async cleanup() {
        const results = {
            deletedRecords: 0,
            deletedFiles: 0,
            errors: []
        };

        try {
            console.log(`🧹 Starting bonafide certificate cleanup (${this.RETENTION_DAYS} days retention)...`);
            
            // Calculate the cutoff date (3 days ago)
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - this.RETENTION_DAYS);
            
            console.log(`📅 Cleaning up certificates created before: ${cutoffDate.toISOString()}`);

            // Find certificates older than the retention period
            const oldCertificates = await BonafideCertificate.findAll({
                where: {
                    created_at: {
                        [Op.lt]: cutoffDate
                    },
                    is_active: true
                },
                attributes: ['id', 'certificate_number', 'created_at', 'certificate_data']
            });

            console.log(`📋 Found ${oldCertificates.length} certificates to clean up`);

            if (oldCertificates.length === 0) {
                console.log('✅ No certificates to clean up');
                return results;
            }

            // Process each certificate
            for (const certificate of oldCertificates) {
                try {
                    // Delete the PDF file if it exists
                    const pdfDeleted = await this.deletePDFFile(certificate.certificate_number);
                    if (pdfDeleted) {
                        results.deletedFiles++;
                    }

                    // Soft delete the database record (set is_active to false)
                    await certificate.update({
                        is_active: false,
                        certificate_data: null // Clear the certificate data to save space
                    });

                    results.deletedRecords++;
                    console.log(`🗑️  Cleaned up certificate: ${certificate.certificate_number} (ID: ${certificate.id})`);

                } catch (error) {
                    const errorMsg = `Failed to clean up certificate ${certificate.certificate_number}: ${error.message}`;
                    console.error(`❌ ${errorMsg}`);
                    results.errors.push(errorMsg);
                }
            }

            // Clean up empty directories
            await this.cleanupEmptyDirectories();

            console.log(`✅ Cleanup completed: ${results.deletedRecords} records, ${results.deletedFiles} files deleted`);
            
            if (results.errors.length > 0) {
                console.log(`⚠️  Cleanup completed with ${results.errors.length} errors`);
            }

            return results;

        } catch (error) {
            const errorMsg = `Bonafide cleanup service failed: ${error.message}`;
            console.error(`❌ ${errorMsg}`);
            results.errors.push(errorMsg);
            return results;
        }
    }

    /**
     * Delete PDF file for a certificate
     * @param {string} certificateNumber 
     * @returns {boolean} True if file was deleted or didn't exist
     */
    async deletePDFFile(certificateNumber) {
        try {
            // Generate the expected filename pattern
            const filename = `bonafide_ALRD_2025_${certificateNumber}.pdf`;
            const filePath = path.join(this.certificatesDir, filename);

            // Check if file exists
            if (fs.existsSync(filePath)) {
                // Delete the file
                fs.unlinkSync(filePath);
                console.log(`🗂️  Deleted PDF file: ${filename}`);
                return true;
            } else {
                console.log(`📄 PDF file not found (may have been already deleted): ${filename}`);
                return false;
            }
        } catch (error) {
            console.error(`❌ Failed to delete PDF file for certificate ${certificateNumber}: ${error.message}`);
            return false;
        }
    }

    /**
     * Clean up empty directories in certificates folder
     */
    async cleanupEmptyDirectories() {
        try {
            if (!fs.existsSync(this.certificatesDir)) {
                return;
            }

            const items = fs.readdirSync(this.certificatesDir);
            
            for (const item of items) {
                const itemPath = path.join(this.certificatesDir, item);
                const stat = fs.statSync(itemPath);
                
                if (stat.isDirectory()) {
                    const dirItems = fs.readdirSync(itemPath);
                    if (dirItems.length === 0) {
                        fs.rmdirSync(itemPath);
                        console.log(`📁 Removed empty directory: ${item}`);
                    }
                }
            }
        } catch (error) {
            console.error(`❌ Failed to clean up empty directories: ${error.message}`);
        }
    }

    /**
     * Get statistics about certificates that will be cleaned up
     * @returns {Object} Cleanup preview statistics
     */
    async getCleanupPreview() {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - this.RETENTION_DAYS);

            const count = await BonafideCertificate.count({
                where: {
                    created_at: {
                        [Op.lt]: cutoffDate
                    },
                    is_active: true
                }
            });

            return {
                certificatesToCleanup: count,
                cutoffDate: cutoffDate.toISOString(),
                retentionDays: this.RETENTION_DAYS
            };
        } catch (error) {
            console.error(`❌ Failed to get cleanup preview: ${error.message}`);
            return {
                certificatesToCleanup: 0,
                cutoffDate: null,
                retentionDays: this.RETENTION_DAYS,
                error: error.message
            };
        }
    }

    /**
     * Force cleanup all inactive certificates (for testing or emergency cleanup)
     * @returns {Object} Cleanup statistics
     */
    async forceCleanupAll() {
        const results = {
            deletedRecords: 0,
            deletedFiles: 0,
            errors: []
        };

        try {
            console.log('🚨 Starting FORCE cleanup of all inactive certificates...');

            const inactiveCertificates = await BonafideCertificate.findAll({
                where: {
                    is_active: false
                },
                attributes: ['id', 'certificate_number']
            });

            console.log(`📋 Found ${inactiveCertificates.length} inactive certificates to permanently delete`);

            for (const certificate of inactiveCertificates) {
                try {
                    // Delete PDF file
                    const pdfDeleted = await this.deletePDFFile(certificate.certificate_number);
                    if (pdfDeleted) {
                        results.deletedFiles++;
                    }

                    // Hard delete the record
                    await certificate.destroy();
                    results.deletedRecords++;

                    console.log(`🗑️  Permanently deleted certificate: ${certificate.certificate_number}`);

                } catch (error) {
                    const errorMsg = `Failed to force delete certificate ${certificate.certificate_number}: ${error.message}`;
                    console.error(`❌ ${errorMsg}`);
                    results.errors.push(errorMsg);
                }
            }

            console.log(`✅ Force cleanup completed: ${results.deletedRecords} records, ${results.deletedFiles} files deleted`);
            return results;

        } catch (error) {
            const errorMsg = `Force cleanup failed: ${error.message}`;
            console.error(`❌ ${errorMsg}`);
            results.errors.push(errorMsg);
            return results;
        }
    }
}

module.exports = BonafideCleanupService;
