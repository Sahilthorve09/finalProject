const crypto = require('crypto');
const UAParser = require('ua-parser-js');

class DeviceFingerprint {
  /**
   * Generate a device fingerprint from request data
   * @param {Object} req - Express request object
   * @returns {Object} Device fingerprint data
   */
  generateFingerprint(req) {
    const parser = new UAParser(req.headers['user-agent']);
    const result = parser.getResult();

    const components = {
      userAgent: req.headers['user-agent'] || '',
      acceptLanguage: req.headers['accept-language'] || '',
      acceptEncoding: req.headers['accept-encoding'] || '',
      browser: result.browser.name || 'unknown',
      browserVersion: result.browser.version || 'unknown',
      os: result.os.name || 'unknown',
      osVersion: result.os.version || 'unknown',
      device: result.device.type || 'desktop',
      deviceVendor: result.device.vendor || 'unknown',
      deviceModel: result.device.model || 'unknown'
    };

    // Generate hash
    const fingerprintString = JSON.stringify(components);
    const hash = crypto
      .createHash('sha256')
      .update(fingerprintString)
      .digest('hex');

    return {
      fingerprint: hash,
      components,
      raw: {
        userAgent: req.headers['user-agent'],
        ipAddress: this.getClientIp(req)
      }
    };
  }

  /**
   * Extract client IP address (handles proxies)
   */
  getClientIp(req) {
    return (
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.headers['x-real-ip'] ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      'unknown'
    );
  }

  /**
   * Parse user agent for detailed information
   */
  parseUserAgent(userAgent) {
    const parser = new UAParser(userAgent);
    return parser.getResult();
  }

  /**
   * Check if device fingerprint is trusted
   * @param {string} fingerprint - Device fingerprint hash
   * @param {Array} trustedDevices - Array of trusted device fingerprints
   * @returns {boolean}
   */
  isTrustedDevice(fingerprint, trustedDevices = []) {
    return trustedDevices.includes(fingerprint);
  }

  /**
   * Calculate similarity between two fingerprints
   * @param {Object} fp1 - First fingerprint components
   * @param {Object} fp2 - Second fingerprint components
   * @returns {number} Similarity score (0-100)
   */
  calculateSimilarity(fp1, fp2) {
    if (!fp1 || !fp2) return 0;

    let matches = 0;
    let total = 0;

    const compareFields = ['browser', 'browserVersion', 'os', 'osVersion', 'device'];

    compareFields.forEach(field => {
      total++;
      if (fp1[field] === fp2[field]) {
        matches++;
      }
    });

    return Math.round((matches / total) * 100);
  }
}

module.exports = new DeviceFingerprint();
