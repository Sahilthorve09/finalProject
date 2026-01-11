const BehaviorLog = require('../../models/BehaviorLog');
const { Op } = require('sequelize');

class BehaviorAnalyzer {
  /**
   * Analyze user behavior patterns to establish baseline
   * @param {number} userId - User ID
   * @param {number} days - Number of days to analyze
   * @returns {Object} Behavior profile
   */
  async analyzeUserBehavior(userId, days = 30) {
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - days);

    const logs = await BehaviorLog.findAll({
      where: {
        userId,
        timestamp: { [Op.gte]: sinceDate },
        success: true
      },
      order: [['timestamp', 'DESC']]
    });

    if (logs.length === 0) {
      return this._getDefaultProfile();
    }

    return {
      userId,
      totalEvents: logs.length,
      loginPatterns: this._analyzeLoginPatterns(logs),
      ipAddresses: this._analyzeIpAddresses(logs),
      devicePatterns: this._analyzeDevices(logs),
      timePatterns: this._analyzeTimePatterns(logs),
      locationPatterns: this._analyzeLocations(logs),
      lastUpdated: new Date()
    };
  }

  /**
   * Analyze login time patterns
   */
  _analyzeLoginPatterns(logs) {
    const logins = logs.filter(log => log.eventType === 'login');
    
    if (logins.length === 0) return null;

    const hours = logins.map(log => new Date(log.timestamp).getHours());
    const days = logins.map(log => new Date(log.timestamp).getDay());

    return {
      totalLogins: logins.length,
      averageLoginsPerDay: logins.length / 30,
      commonHours: this._getMostCommon(hours),
      commonDays: this._getMostCommon(days),
      hourDistribution: this._getDistribution(hours, 24),
      dayDistribution: this._getDistribution(days, 7)
    };
  }

  /**
   * Analyze IP address patterns
   */
  _analyzeIpAddresses(logs) {
    const ips = logs
      .filter(log => log.ipAddress)
      .map(log => log.ipAddress);

    const uniqueIps = [...new Set(ips)];
    const ipCounts = {};

    ips.forEach(ip => {
      ipCounts[ip] = (ipCounts[ip] || 0) + 1;
    });

    return {
      uniqueIps: uniqueIps.length,
      commonIps: Object.entries(ipCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([ip, count]) => ({ ip, count })),
      ipAddresses: uniqueIps
    };
  }

  /**
   * Analyze device patterns
   */
  _analyzeDevices(logs) {
    const devices = logs
      .filter(log => log.deviceFingerprint)
      .map(log => log.deviceFingerprint);

    const uniqueDevices = [...new Set(devices)];
    
    return {
      uniqueDevices: uniqueDevices.length,
      deviceFingerprints: uniqueDevices
    };
  }

  /**
   * Analyze time-of-day patterns
   */
  _analyzeTimePatterns(logs) {
    const timestamps = logs.map(log => new Date(log.timestamp));
    const hours = timestamps.map(ts => ts.getHours());
    
    // Calculate mean and standard deviation for hour of day
    const meanHour = this._calculateMean(hours);
    const stdHour = this._calculateStdDev(hours, meanHour);

    return {
      meanHour: Math.round(meanHour),
      stdHour: Math.round(stdHour * 10) / 10,
      peakHours: this._getMostCommon(hours).slice(0, 3)
    };
  }

  /**
   * Analyze location patterns
   */
  _analyzeLocations(logs) {
    const locations = logs
      .filter(log => log.location && log.location.country)
      .map(log => log.location);

    if (locations.length === 0) return null;

    const countries = locations.map(loc => loc.country);
    const uniqueCountries = [...new Set(countries)];

    return {
      uniqueCountries: uniqueCountries.length,
      commonCountries: this._getMostCommon(countries).slice(0, 3),
      countries: uniqueCountries
    };
  }

  /**
   * Helper: Get most common elements
   */
  _getMostCommon(array) {
    const counts = {};
    array.forEach(item => {
      counts[item] = (counts[item] || 0) + 1;
    });

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([item]) => item);
  }

  /**
   * Helper: Get distribution of values
   */
  _getDistribution(array, buckets) {
    const distribution = Array(buckets).fill(0);
    array.forEach(val => {
      if (val >= 0 && val < buckets) {
        distribution[val]++;
      }
    });
    return distribution;
  }

  /**
   * Helper: Calculate mean
   */
  _calculateMean(values) {
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  /**
   * Helper: Calculate standard deviation
   */
  _calculateStdDev(values, mean) {
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    const avgSquaredDiff = this._calculateMean(squaredDiffs);
    return Math.sqrt(avgSquaredDiff);
  }

  /**
   * Get default profile for new users
   */
  _getDefaultProfile() {
    return {
      totalEvents: 0,
      loginPatterns: null,
      ipAddresses: { uniqueIps: 0, commonIps: [], ipAddresses: [] },
      devicePatterns: { uniqueDevices: 0, deviceFingerprints: [] },
      timePatterns: null,
      locationPatterns: null,
      isNewUser: true,
      lastUpdated: new Date()
    };
  }

  /**
   * Log a new behavior event
   */
  async logBehavior(data) {
    try {
      return await BehaviorLog.create({
        userId: data.userId,
        eventType: data.eventType,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        deviceFingerprint: data.deviceFingerprint,
        location: data.location,
        success: data.success !== false,
        riskScore: data.riskScore,
        anomalyDetected: data.anomalyDetected || false,
        metadata: data.metadata || {}
      });
    } catch (error) {
      console.error('Error logging behavior:', error);
      throw error;
    }
  }
}

module.exports = new BehaviorAnalyzer();
