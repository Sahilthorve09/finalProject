const deviceFingerprint = require('./deviceFingerprint');
const geoLocation = require('./geoLocation');

class ContextValidator {
  /**
   * Collect complete context from request
   * @param {Object} req - Express request object
   * @returns {Object} Complete context data
   */
  collectContext(req) {
    const ipAddress = deviceFingerprint.getClientIp(req);
    const device = deviceFingerprint.generateFingerprint(req);
    const location = geoLocation.getLocation(ipAddress);

    return {
      ipAddress,
      deviceFingerprint: device.fingerprint,
      deviceInfo: device.components,
      location,
      userAgent: req.headers['user-agent'],
      timestamp: new Date(),
      headers: {
        acceptLanguage: req.headers['accept-language'],
        acceptEncoding: req.headers['accept-encoding'],
        referer: req.headers['referer']
      }
    };
  }

  /**
   * Validate context against user's historical patterns and policies
   * @param {Object} context - Current context
   * @param {Object} user - User object with historical data
   * @param {Object} policies - Context policies to enforce
   * @returns {Object} Validation result
   */
  async validateContext(context, user, policies = {}) {
    const violations = [];
    let score = 0;

    // Validate device
    if (policies.requireTrustedDevice && user.trustedDevices) {
      const isTrusted = deviceFingerprint.isTrustedDevice(
        context.deviceFingerprint,
        user.trustedDevices
      );
      
      if (!isTrusted) {
        violations.push({
          type: 'untrusted_device',
          severity: 'high',
          message: 'Device not in trusted list'
        });
        score += 30;
      }
    }

    // Validate location
    if (policies.allowedCountries && policies.allowedCountries.length > 0) {
      const isAllowed = geoLocation.isAllowedLocation(
        context.location,
        policies.allowedCountries
      );

      if (!isAllowed) {
        violations.push({
          type: 'restricted_location',
          severity: 'critical',
          message: `Access from ${context.location.country} is not allowed`
        });
        score += 50;
      }
    }

    // Validate time of access
    if (policies.allowedHours) {
      const currentHour = new Date().getHours();
      const isAllowedTime = this._isWithinAllowedHours(
        currentHour,
        policies.allowedHours
      );

      if (!isAllowedTime) {
        violations.push({
          type: 'outside_allowed_hours',
          severity: 'medium',
          message: `Access attempt outside allowed hours (${policies.allowedHours.start}-${policies.allowedHours.end})`
        });
        score += 25;
      }
    }

    // Validate day of week
    if (policies.allowedDays) {
      const currentDay = new Date().getDay();
      const isAllowedDay = policies.allowedDays.includes(currentDay);

      if (!isAllowedDay) {
        violations.push({
          type: 'outside_allowed_days',
          severity: 'low',
          message: 'Access attempt on restricted day'
        });
        score += 15;
      }
    }

    // Check IP change
    if (user.lastLoginIP && user.lastLoginIP !== context.ipAddress) {
      violations.push({
        type: 'ip_change',
        severity: 'low',
        message: `IP changed from ${user.lastLoginIP} to ${context.ipAddress}`
      });
      score += 10;
    }

    return {
      isValid: violations.length === 0,
      violations,
      riskScore: Math.min(score, 100),
      context
    };
  }

  /**
   * Check if current hour is within allowed hours
   */
  _isWithinAllowedHours(currentHour, allowedHours) {
    const { start, end } = allowedHours;

    if (start < end) {
      // Normal range (e.g., 9-17)
      return currentHour >= start && currentHour < end;
    } else {
      // Overnight range (e.g., 22-6)
      return currentHour >= start || currentHour < end;
    }
  }

  /**
   * Build context-aware token payload
   */
  buildContextualTokenPayload(userId, context) {
    return {
      userId,
      ipAddress: context.ipAddress,
      deviceFingerprint: context.deviceFingerprint,
      location: context.location.country,
      issuedAt: new Date().toISOString()
    };
  }

  /**
   * Verify token context matches current request context
   */
  verifyTokenContext(tokenContext, currentContext, strictMode = false) {
    const issues = [];

    // Check IP address
    if (tokenContext.ipAddress !== currentContext.ipAddress) {
      issues.push({
        type: 'ip_mismatch',
        severity: strictMode ? 'high' : 'medium',
        expected: tokenContext.ipAddress,
        actual: currentContext.ipAddress
      });
    }

    // Check device fingerprint
    if (strictMode && tokenContext.deviceFingerprint !== currentContext.deviceFingerprint) {
      issues.push({
        type: 'device_mismatch',
        severity: 'high',
        message: 'Device fingerprint does not match token'
      });
    }

    // Check location (country level)
    if (strictMode && tokenContext.location !== currentContext.location.country) {
      issues.push({
        type: 'location_mismatch',
        severity: 'medium',
        expected: tokenContext.location,
        actual: currentContext.location.country
      });
    }

    return {
      isValid: issues.length === 0,
      issues,
      requiresReauth: issues.some(i => i.severity === 'high')
    };
  }

  /**
   * Get context summary for logging
   */
  getContextSummary(context) {
    return {
      ip: context.ipAddress,
      device: `${context.deviceInfo?.browser || 'unknown'} on ${context.deviceInfo?.os || 'unknown'}`,
      location: `${context.location?.city || 'unknown'}, ${context.location?.country || 'unknown'}`,
      timestamp: context.timestamp
    };
  }
}

module.exports = new ContextValidator();
