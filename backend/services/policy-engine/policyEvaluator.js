const fs = require('fs');
const path = require('path');

class PolicyEvaluator {
  constructor() {
    this.policies = [];
    this.loadPolicies();
  }

  /**
   * Load policies from configuration file
   */
  loadPolicies() {
    try {
      const policiesPath = path.join(__dirname, '../../config/policies/abac-policies.json');
      if (fs.existsSync(policiesPath)) {
        const data = fs.readFileSync(policiesPath, 'utf8');
        const config = JSON.parse(data);
        this.policies = config.policies || [];
        this.defaultPolicy = config.default_policy;
        console.log(`Loaded ${this.policies.length} ABAC policies`);
      } else {
        console.warn('ABAC policies file not found, using empty policy set');
        this.policies = [];
        this.defaultPolicy = { effect: 'allow' };
      }
    } catch (error) {
      console.error('Error loading policies:', error);
      this.policies = [];
      this.defaultPolicy = { effect: 'allow' };
    }
  }

  /**
   * Evaluate hybrid RBAC + ABAC policies
   * @param {Object} request - Request context
   * @returns {Object} Policy decision
   */
  async evaluatePolicy(request) {
    const { user, resource, action, context, riskScore } = request;

    // First, check traditional RBAC
    const rbacDecision = this._evaluateRBAC(user, resource, action);
    
    // If RBAC denies, that's final
    if (rbacDecision.effect === 'deny') {
      return rbacDecision;
    }

    // Apply ABAC policies
    const applicablePolicies = this._getApplicablePolicies(user, resource, action);
    
    if (applicablePolicies.length === 0) {
      // No ABAC policies apply, use default
      return {
        effect: 'allow',
        reason: 'No ABAC policies matched, RBAC allows',
        source: 'default',
        matchedPolicies: []
      };
    }

    // Sort by priority (higher first)
    applicablePolicies.sort((a, b) => b.priority - a.priority);

    // Evaluate conditions for each policy
    for (const policy of applicablePolicies) {
      const conditionResult = this._evaluateConditions(policy.conditions, {
        user,
        context,
        resource,
        riskScore
      });

      if (conditionResult.matches) {
        return {
          effect: policy.effect,
          reason: conditionResult.reason || policy.description,
          policy: policy.name,
          source: 'abac',
          matchedPolicies: [policy.name]
        };
      }
    }

    // No conditions matched, use default
    return {
      effect: this.defaultPolicy.effect,
      reason: 'No ABAC conditions matched',
      source: 'default',
      matchedPolicies: []
    };
  }

  /**
   * Traditional RBAC evaluation
   */
  _evaluateRBAC(user, resource, action) {
    // This integrates with existing RBAC middleware
    // For now, we assume RBAC passed (middleware already checked)
    return { effect: 'allow', source: 'rbac' };
  }

  /**
   * Get policies applicable to this request
   */
  _getApplicablePolicies(user, resource, action) {
    return this.policies.filter(policy => {
      // Check if policy is active
      if (policy.isActive === false) return false;

      // Check role match
      const roleMatches = this._matchesRole(policy.roles, user.userType);
      if (!roleMatches) return false;

      // Check resource match
      const resourceMatches = this._matchesResource(policy.resources, resource);
      if (!resourceMatches) return false;

      // Check action match
      const actionMatches = this._matchesAction(policy.actions, action);
      if (!actionMatches) return false;

      return true;
    });
  }

  /**
   * Check if user's role matches policy roles
   */
  _matchesRole(policyRoles, userRole) {
    if (!policyRoles || policyRoles.length === 0) return true;
    if (policyRoles.includes('*')) return true;
    return policyRoles.includes(userRole);
  }

  /**
   * Check if resource matches policy resources (supports wildcards)
   */
  _matchesResource(policyResources, resource) {
    if (!policyResources || policyResources.length === 0) return true;
    if (policyResources.includes('*')) return true;

    return policyResources.some(pattern => {
      // Convert wildcard pattern to regex
      const regexPattern = pattern
        .replace(/\*/g, '.*')
        .replace(/\//g, '\\/');
      const regex = new RegExp(`^${regexPattern}$`);
      return regex.test(resource);
    });
  }

  /**
   * Check if action matches policy actions
   */
  _matchesAction(policyActions, action) {
    if (!policyActions || policyActions.length === 0) return true;
    if (policyActions.includes('*')) return true;
    return policyActions.includes(action.toUpperCase());
  }

  /**
   * Evaluate ABAC conditions
   */
  _evaluateConditions(conditions, evalContext) {
    if (!conditions || Object.keys(conditions).length === 0) {
      return { matches: true };
    }

    const { user, context, resource, riskScore } = evalContext;
    const reasons = [];

    // Evaluate each condition type
    for (const [conditionType, condition] of Object.entries(conditions)) {
      let result;

      switch (conditionType) {
        case 'time':
          result = this._evaluateTimeCondition(condition);
          break;
        case 'days':
          result = this._evaluateDayCondition(condition);
          break;
        case 'location':
          result = this._evaluateLocationCondition(condition, context);
          break;
        case 'department':
          result = this._evaluateDepartmentCondition(condition, user, resource);
          break;
        case 'device':
          result = this._evaluateDeviceCondition(condition, context, user);
          break;
        case 'risk_score':
          result = this._evaluateRiskScoreCondition(condition, riskScore);
          break;
        case 'owner':
          result = this._evaluateOwnershipCondition(condition, user, resource);
          break;
        case 'ip_change':
          result = this._evaluateIpChangeCondition(condition, user, context);
          break;
        default:
          result = { matches: false, reason: `Unknown condition type: ${conditionType}` };
      }

      if (!result.matches) {
        return { matches: false, reason: result.reason };
      }

      if (result.reason) {
        reasons.push(result.reason);
      }
    }

    return {
      matches: true,
      reason: reasons.length > 0 ? reasons.join('; ') : 'All conditions matched'
    };
  }

  /**
   * Evaluate time-based condition
   */
  _evaluateTimeCondition(condition) {
    const currentHour = new Date().getHours();
    const { operator, hours } = condition;

    switch (operator) {
      case 'between':
        const inRange = currentHour >= hours.start && currentHour < hours.end;
        return {
          matches: inRange,
          reason: inRange ? null : `Current hour ${currentHour} outside allowed range ${hours.start}-${hours.end}`
        };
      case 'outside':
        const outside = currentHour < hours.start || currentHour >= hours.end;
        return {
          matches: outside,
          reason: outside ? `Access outside business hours` : null
        };
      default:
        return { matches: false, reason: 'Unknown time operator' };
    }
  }

  /**
   * Evaluate day-of-week condition
   */
  _evaluateDayCondition(condition) {
    const currentDay = new Date().getDay();
    const { operator, values } = condition;

    switch (operator) {
      case 'in':
        return {
          matches: values.includes(currentDay),
          reason: values.includes(currentDay) ? null : 'Current day not in allowed days'
        };
      case 'not_in':
        return {
          matches: !values.includes(currentDay),
          reason: !values.includes(currentDay) ? null : 'Current day is restricted'
        };
      default:
        return { matches: false, reason: 'Unknown day operator' };
    }
  }

  /**
   * Evaluate location condition
   */
  _evaluateLocationCondition(condition, context) {
    const { operator, attribute, values } = condition;
    const actualValue = this._getNestedValue(context, attribute);

    switch (operator) {
      case 'in':
        return {
          matches: values.includes(actualValue),
          reason: values.includes(actualValue) ? null : `Location ${actualValue} not allowed`
        };
      case 'not_in':
        return {
          matches: !values.includes(actualValue),
          reason: !values.includes(actualValue) ? null : `Location ${actualValue} is restricted`
        };
      default:
        return { matches: false, reason: 'Unknown location operator' };
    }
  }

  /**
   * Evaluate department condition
   */
  _evaluateDepartmentCondition(condition, user, resource) {
    const { operator, attribute, compareWith } = condition;
    const userDept = this._getNestedValue({ user }, attribute);
    const resourceDept = this._getNestedValue({ resource }, compareWith);

    if (operator === 'equals') {
      return {
        matches: userDept === resourceDept,
        reason: userDept === resourceDept ? null : 'Department mismatch'
      };
    }

    return { matches: false };
  }

  /**
   * Evaluate device condition
   */
  _evaluateDeviceCondition(condition, context, user) {
    const { operator, attribute, compareWith } = condition;
    const deviceFp = this._getNestedValue({ context }, attribute);
    const trustedDevices = this._getNestedValue({ user }, compareWith) || [];

    if (operator === 'not_in') {
      return {
        matches: !trustedDevices.includes(deviceFp),
        reason: !trustedDevices.includes(deviceFp) ? 'Untrusted device' : null
      };
    }

    return { matches: false };
  }

  /**
   * Evaluate risk score condition
   */
  _evaluateRiskScoreCondition(condition, riskScore) {
    const { operator, value } = condition;

    switch (operator) {
      case 'greater_than':
        return {
          matches: riskScore > value,
          reason: riskScore > value ? `High risk score: ${riskScore}` : null
        };
      case 'less_than':
        return {
          matches: riskScore < value,
          reason: riskScore < value ? null : `Risk score ${riskScore} too high`
        };
      default:
        return { matches: false };
    }
  }

  /**
   * Evaluate ownership condition
   */
  _evaluateOwnershipCondition(condition, user, resource) {
    const { operator, attribute, compareWith } = condition;
    const userId = this._getNestedValue({ user }, attribute);
    const resourceOwnerId = this._getNestedValue({ resource }, compareWith);

    if (operator === 'equals') {
      return {
        matches: userId === resourceOwnerId,
        reason: userId === resourceOwnerId ? null : 'User does not own this resource'
      };
    }

    return { matches: false };
  }

  /**
   * Evaluate IP change condition
   */
  _evaluateIpChangeCondition(condition, user, context) {
    const ipChanged = user.lastLoginIP && user.lastLoginIP !== context.ipAddress;

    if (condition.operator === 'true') {
      return {
        matches: ipChanged,
        reason: ipChanged ? 'IP address changed' : null
      };
    }

    return { matches: false };
  }

  /**
   * Get nested object value by dot notation
   */
  _getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Reload policies (hot reload)
   */
  reloadPolicies() {
    this.loadPolicies();
  }
}

module.exports = new PolicyEvaluator();
