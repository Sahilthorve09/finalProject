const behaviorAnalyzer = require('./behaviorAnalyzer');

class AnomalyDetector {
  /**
   * Detect anomalies in current login attempt based on user's behavior profile
   * @param {number} userId - User ID
   * @param {Object} context - Current login context
   * @returns {Object} Anomaly detection results
   */
  async detectAnomalies(userId, context) {
    const profile = await behaviorAnalyzer.analyzeUserBehavior(userId);
    
    if (profile.isNewUser) {
      return {
        hasAnomaly: false,
        anomalies: [],
        score: 0,
        message: 'New user - no baseline established'
      };
    }

    const anomalies = [];
    let totalScore = 0;

    // Check time-of-day anomaly
    const timeAnomaly = this._detectTimeAnomaly(context, profile);
    if (timeAnomaly.isAnomaly) {
      anomalies.push(timeAnomaly);
      totalScore += timeAnomaly.severity;
    }

    // Check IP address anomaly
    const ipAnomaly = this._detectIpAnomaly(context, profile);
    if (ipAnomaly.isAnomaly) {
      anomalies.push(ipAnomaly);
      totalScore += ipAnomaly.severity;
    }

    // Check device anomaly
    const deviceAnomaly = this._detectDeviceAnomaly(context, profile);
    if (deviceAnomaly.isAnomaly) {
      anomalies.push(deviceAnomaly);
      totalScore += deviceAnomaly.severity;
    }

    // Check location anomaly
    const locationAnomaly = this._detectLocationAnomaly(context, profile);
    if (locationAnomaly.isAnomaly) {
      anomalies.push(locationAnomaly);
      totalScore += locationAnomaly.severity;
    }

    // Check velocity (impossible travel)
    const velocityAnomaly = await this._detectVelocityAnomaly(userId, context);
    if (velocityAnomaly.isAnomaly) {
      anomalies.push(velocityAnomaly);
      totalScore += velocityAnomaly.severity;
    }

    return {
      hasAnomaly: anomalies.length > 0,
      anomalies,
      score: Math.min(totalScore, 100), // Cap at 100
      anomalyCount: anomalies.length
    };
  }

  /**
   * Detect time-of-day anomaly using statistical analysis
   */
  _detectTimeAnomaly(context, profile) {
    if (!profile.timePatterns || !context.timestamp) {
      return { isAnomaly: false };
    }

    const currentHour = new Date(context.timestamp).getHours();
    const { meanHour, stdHour, peakHours } = profile.timePatterns;

    // Check if current hour is within 2 standard deviations
    const deviation = Math.abs(currentHour - meanHour);
    const normalizedDeviation = stdHour > 0 ? deviation / stdHour : 0;

    const isAnomaly = normalizedDeviation > 2 && !peakHours.includes(currentHour.toString());

    return {
      isAnomaly,
      type: 'time_anomaly',
      severity: isAnomaly ? Math.min(normalizedDeviation * 10, 30) : 0,
      details: {
        currentHour,
        expectedHour: meanHour,
        deviation: normalizedDeviation.toFixed(2),
        message: `Login at unusual hour (${currentHour}:00, typically ${meanHour}:00)`
      }
    };
  }

  /**
   * Detect IP address anomaly
   */
  _detectIpAnomaly(context, profile) {
    if (!profile.ipAddresses || !context.ipAddress) {
      return { isAnomaly: false };
    }

    const { ipAddresses, uniqueIps } = profile.ipAddresses;
    const isKnownIp = ipAddresses.includes(context.ipAddress);

    // New IP is suspicious if user has established pattern
    const isAnomaly = !isKnownIp && uniqueIps > 0 && profile.totalEvents > 10;

    return {
      isAnomaly,
      type: 'ip_anomaly',
      severity: isAnomaly ? (uniqueIps === 1 ? 40 : 25) : 0,
      details: {
        currentIp: context.ipAddress,
        knownIps: uniqueIps,
        message: isAnomaly 
          ? `New IP address detected (user typically uses ${uniqueIps} IP(s))`
          : 'Known IP address'
      }
    };
  }

  /**
   * Detect device fingerprint anomaly
   */
  _detectDeviceAnomaly(context, profile) {
    if (!profile.devicePatterns || !context.deviceFingerprint) {
      return { isAnomaly: false };
    }

    const { deviceFingerprints, uniqueDevices } = profile.devicePatterns;
    const isKnownDevice = deviceFingerprints.includes(context.deviceFingerprint);

    const isAnomaly = !isKnownDevice && uniqueDevices > 0 && profile.totalEvents > 5;

    return {
      isAnomaly,
      type: 'device_anomaly',
      severity: isAnomaly ? (uniqueDevices === 1 ? 35 : 20) : 0,
      details: {
        knownDevices: uniqueDevices,
        message: isAnomaly
          ? `New device detected (user typically uses ${uniqueDevices} device(s))`
          : 'Known device'
      }
    };
  }

  /**
   * Detect location anomaly
   */
  _detectLocationAnomaly(context, profile) {
    if (!profile.locationPatterns || !context.location) {
      return { isAnomaly: false };
    }

    const { countries } = profile.locationPatterns;
    const currentCountry = context.location.country;
    const isKnownCountry = countries.includes(currentCountry);

    const isAnomaly = !isKnownCountry && profile.totalEvents > 10;

    return {
      isAnomaly,
      type: 'location_anomaly',
      severity: isAnomaly ? 45 : 0,
      details: {
        currentCountry,
        knownCountries: countries,
        message: isAnomaly
          ? `Login from new country: ${currentCountry}`
          : `Login from known country: ${currentCountry}`
      }
    };
  }

  /**
   * Detect impossible travel (velocity anomaly)
   */
  async _detectVelocityAnomaly(userId, context) {
    if (!context.location) {
      return { isAnomaly: false };
    }

    // Get last login with location
    const { Op } = require('sequelize');
    const BehaviorLog = require('../../models/BehaviorLog');

    const lastLogin = await BehaviorLog.findOne({
      where: {
        userId,
        eventType: 'login',
        location: { [Op.ne]: null },
        success: true
      },
      order: [['timestamp', 'DESC']]
    });

    if (!lastLogin || !lastLogin.location) {
      return { isAnomaly: false };
    }

    // Calculate time difference (in hours)
    const timeDiff = (new Date(context.timestamp) - new Date(lastLogin.timestamp)) / (1000 * 60 * 60);

    // Calculate distance (simplified Haversine)
    const distance = this._calculateDistance(
      lastLogin.location.lat,
      lastLogin.location.lon,
      context.location.lat,
      context.location.lon
    );

    // Maximum possible speed (km/h) - commercial flight ~900 km/h
    const velocity = distance / timeDiff;
    const maxReasonableSpeed = 900; // km/h

    const isAnomaly = velocity > maxReasonableSpeed && timeDiff < 12;

    return {
      isAnomaly,
      type: 'velocity_anomaly',
      severity: isAnomaly ? 50 : 0,
      details: {
        distance: Math.round(distance),
        timeDiff: Math.round(timeDiff * 10) / 10,
        velocity: Math.round(velocity),
        message: isAnomaly
          ? `Impossible travel: ${Math.round(distance)}km in ${Math.round(timeDiff)}h (${Math.round(velocity)}km/h)`
          : 'Travel velocity within normal range'
      }
    };
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  _calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = this._toRadians(lat2 - lat1);
    const dLon = this._toRadians(lon2 - lon1);

    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this._toRadians(lat1)) * Math.cos(this._toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  _toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }
}

module.exports = new AnomalyDetector();
