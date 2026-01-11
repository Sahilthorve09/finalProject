const anomalyDetector = require('./anomalyDetector');

class RiskScorer {
  constructor() {
    // Risk thresholds by role (can be loaded from config)
    this.roleThresholds = {
      admin: {
        low: 20,
        medium: 40,
        high: 60,
        critical: 80
      },
      faculty: {
        low: 30,
        medium: 50,
        high: 70,
        critical: 85
      },
      student: {
        low: 40,
        medium: 60,
        high: 80,
        critical: 90
      }
    };

    // Risk mitigation actions
    this.mitigationActions = {
      low: ['log_event'],
      medium: ['log_event', 'flag_for_monitoring'],
      high: ['log_event', 'require_mfa', 'notify_admin'],
      critical: ['log_event', 'block_access', 'notify_admin', 'trigger_investigation']
    };
  }

  /**
   * Calculate comprehensive risk score for a login attempt
   * @param {number} userId - User ID
   * @param {Object} context - Login context
   * @param {Object} user - User object with role information
   * @returns {Object} Risk assessment
   */
  async calculateRiskScore(userId, context, user) {
    // Detect anomalies
    const anomalyResult = await anomalyDetector.detectAnomalies(userId, context);
    
    // Base risk from anomalies
    let riskScore = anomalyResult.score;

    // Apply role-based weighting
    const roleWeight = this._getRoleWeight(user.userType);
    riskScore = riskScore * roleWeight;

    // Apply time-based factors
    const timeFactor = this._getTimeFactor(context.timestamp);
    riskScore = riskScore * timeFactor;

    // Apply failed login history factor
    const failedLoginFactor = this._getFailedLoginFactor(user);
    riskScore = riskScore + failedLoginFactor;

    // Check recent password changes (reduces risk)
    const passwordChangeFactor = this._getPasswordChangeFactor(user);
    riskScore = riskScore * passwordChangeFactor;

    // Cap score at 100
    riskScore = Math.min(Math.round(riskScore), 100);

    // Determine risk level and actions
    const riskLevel = this._getRiskLevel(riskScore, user.userType);
    const requiredActions = this._getRequiredActions(riskLevel);

    return {
      riskScore,
      riskLevel,
      anomalies: anomalyResult.anomalies,
      anomalyCount: anomalyResult.anomalyCount,
      requiredActions,
      requiresMFA: requiredActions.includes('require_mfa'),
      shouldBlock: requiredActions.includes('block_access'),
      factors: {
        baseAnomalyScore: anomalyResult.score,
        roleWeight,
        timeFactor,
        failedLoginFactor,
        passwordChangeFactor
      },
      recommendation: this._getRecommendation(riskLevel, riskScore)
    };
  }

  /**
   * Get role-based weight multiplier
   * Higher-privilege roles get higher weights (more sensitive)
   */
  _getRoleWeight(userType) {
    const weights = {
      admin: 1.5,      // Admin access is most sensitive
      faculty: 1.2,    // Faculty access is moderately sensitive
      student: 1.0     // Student access baseline
    };
    return weights[userType] || 1.0;
  }

  /**
   * Get time-based risk factor
   * Access during unusual hours increases risk
   */
  _getTimeFactor(timestamp) {
    const hour = new Date(timestamp).getHours();
    const day = new Date(timestamp).getDay();

    // Weekend access
    if (day === 0 || day === 6) {
      return 1.1;
    }

    // Late night access (11 PM - 5 AM)
    if (hour >= 23 || hour <= 5) {
      return 1.3;
    }

    // Early morning (5 AM - 7 AM)
    if (hour >= 5 && hour <= 7) {
      return 1.1;
    }

    // Normal business hours
    return 1.0;
  }

  /**
   * Get failed login factor based on recent attempts
   */
  _getFailedLoginFactor(user) {
    if (!user.failedLoginAttempts) {
      return 0;
    }

    // Add risk for recent failed attempts
    return Math.min(user.failedLoginAttempts * 10, 30);
  }

  /**
   * Get password change factor
   * Recent password change reduces risk
   */
  _getPasswordChangeFactor(user) {
    if (!user.passwordChangedAt) {
      return 1.0;
    }

    const daysSinceChange = (Date.now() - new Date(user.passwordChangedAt)) / (1000 * 60 * 60 * 24);

    // Password changed in last 7 days - reduce risk
    if (daysSinceChange < 7) {
      return 0.8;
    }

    // Password changed in last 30 days - slight reduction
    if (daysSinceChange < 30) {
      return 0.9;
    }

    // Old password - increase risk slightly
    if (daysSinceChange > 365) {
      return 1.2;
    }

    return 1.0;
  }

  /**
   * Determine risk level based on score and role
   */
  _getRiskLevel(score, userType) {
    const thresholds = this.roleThresholds[userType] || this.roleThresholds.student;

    if (score >= thresholds.critical) return 'critical';
    if (score >= thresholds.high) return 'high';
    if (score >= thresholds.medium) return 'medium';
    if (score >= thresholds.low) return 'low';
    return 'minimal';
  }

  /**
   * Get required mitigation actions based on risk level
   */
  _getRequiredActions(riskLevel) {
    return this.mitigationActions[riskLevel] || ['log_event'];
  }

  /**
   * Get human-readable recommendation
   */
  _getRecommendation(riskLevel, score) {
    const recommendations = {
      minimal: `Low risk (${score}/100). Allow access with standard monitoring.`,
      low: `Low risk (${score}/100). Allow access with enhanced logging.`,
      medium: `Medium risk (${score}/100). Allow access but flag for monitoring and consider MFA.`,
      high: `High risk (${score}/100). Require MFA verification before granting access.`,
      critical: `Critical risk (${score}/100). Block access and require manual admin review.`
    };
    return recommendations[riskLevel] || recommendations.minimal;
  }

  /**
   * Quick risk check (lightweight version for every request)
   */
  async quickRiskCheck(userId, context) {
    // Simplified risk check for zero-trust middleware
    let riskScore = 0;

    // Check if IP changed
    if (context.lastKnownIp && context.lastKnownIp !== context.ipAddress) {
      riskScore += 20;
    }

    // Check if device changed
    if (context.lastKnownDevice && context.lastKnownDevice !== context.deviceFingerprint) {
      riskScore += 25;
    }

    // Check time since last activity
    if (context.lastActivity) {
      const hoursSinceActivity = (Date.now() - new Date(context.lastActivity)) / (1000 * 60 * 60);
      if (hoursSinceActivity > 24) {
        riskScore += 15;
      }
    }

    return {
      riskScore: Math.min(riskScore, 100),
      requiresReauth: riskScore > 50,
      shouldElevateMonitoring: riskScore > 30
    };
  }
}

module.exports = new RiskScorer();
