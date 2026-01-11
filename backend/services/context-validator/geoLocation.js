const geoip = require('geoip-lite');

class GeoLocation {
  /**
   * Get geographic location from IP address
   * @param {string} ipAddress - IP address
   * @returns {Object} Location data
   */
  getLocation(ipAddress) {
    // Handle localhost and private IPs
    if (this.isPrivateIP(ipAddress)) {
      return {
        country: 'LOCAL',
        region: 'LOCAL',
        city: 'localhost',
        lat: 0,
        lon: 0,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        isPrivate: true
      };
    }

    const geo = geoip.lookup(ipAddress);

    if (!geo) {
      return {
        country: 'UNKNOWN',
        region: null,
        city: null,
        lat: null,
        lon: null,
        timezone: null,
        isPrivate: false,
        error: 'Could not determine location'
      };
    }

    return {
      country: geo.country,
      region: geo.region,
      city: geo.city,
      lat: geo.ll[0],
      lon: geo.ll[1],
      timezone: geo.timezone,
      range: geo.range,
      isPrivate: false
    };
  }

  /**
   * Check if IP is private/local
   */
  isPrivateIP(ip) {
    const privateRanges = [
      /^127\./,                    // Loopback
      /^10\./,                     // Class A private
      /^172\.(1[6-9]|2\d|3[01])\./, // Class B private
      /^192\.168\./,               // Class C private
      /^::1$/,                     // IPv6 loopback
      /^fe80:/,                    // IPv6 link-local
      /^fc00:/,                    // IPv6 unique local
      /^::ffff:127\./              // IPv4-mapped IPv6 loopback
    ];

    return privateRanges.some(range => range.test(ip));
  }

  /**
   * Check if location is within allowed countries
   */
  isAllowedLocation(location, allowedCountries = []) {
    if (allowedCountries.length === 0) return true;
    if (location.isPrivate) return true;
    return allowedCountries.includes(location.country);
  }

  /**
   * Calculate distance between two locations (Haversine formula)
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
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

  /**
   * Check if two locations are suspiciously far apart given time difference
   */
  isPossibleTravel(location1, location2, timeDiffHours) {
    if (!location1.lat || !location2.lat) return true;

    const distance = this.calculateDistance(
      location1.lat,
      location1.lon,
      location2.lat,
      location2.lon
    );

    // Maximum speed: ~900 km/h (commercial flight)
    const maxDistance = timeDiffHours * 900;

    return distance <= maxDistance;
  }

  /**
   * Get timezone offset difference
   */
  getTimezoneOffset(timezone1, timezone2) {
    try {
      const now = new Date();
      const offset1 = this._getOffset(now, timezone1);
      const offset2 = this._getOffset(now, timezone2);
      return Math.abs(offset1 - offset2);
    } catch (error) {
      return null;
    }
  }

  _getOffset(date, timeZone) {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short'
    });
    const parts = formatter.formatToParts(date);
    const timeZoneName = parts.find(part => part.type === 'timeZoneName').value;
    const match = timeZoneName.match(/GMT([+-]\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  _toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }
}

module.exports = new GeoLocation();
