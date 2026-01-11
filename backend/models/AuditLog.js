const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const crypto = require('crypto');

const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  eventType: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'Type of event: login, access, modify, delete, etc.'
  },
  resource: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'Resource/endpoint accessed'
  },
  action: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'HTTP method or action performed'
  },
  status: {
    type: DataTypes.ENUM('success', 'failure', 'denied'),
    allowNull: false
  },
  ipAddress: {
    type: DataTypes.STRING(45),
    allowNull: true
  },
  userAgent: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  context: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Request context: location, device, etc.'
  },
  riskScore: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  policyDecision: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'ABAC policy evaluation result'
  },
  details: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Additional event details'
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  // Hash chain fields for immutability
  currentHash: {
    type: DataTypes.STRING(64),
    allowNull: false,
    unique: true,
    comment: 'SHA-256 hash of this entry'
  },
  previousHash: {
    type: DataTypes.STRING(64),
    allowNull: true,
    comment: 'Hash of previous entry (chain link)'
  },
  sequence: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    comment: 'Sequential entry number for chain integrity'
  }
}, {
  tableName: 'audit_logs',
  timestamps: false,
  indexes: [
    { fields: ['userId'] },
    { fields: ['eventType'] },
    { fields: ['timestamp'] },
    { fields: ['status'] },
    { fields: ['sequence'] },
    { fields: ['currentHash'], unique: true }
  ],
  hooks: {
    beforeCreate: async (log) => {
      // Get the last audit log entry
      const lastLog = await AuditLog.findOne({
        order: [['sequence', 'DESC']],
        attributes: ['sequence', 'currentHash']
      });

      // Set sequence and previous hash
      log.sequence = lastLog ? lastLog.sequence + 1 : 1;
      log.previousHash = lastLog ? lastLog.currentHash : null;

      // Calculate current hash
      log.currentHash = calculateHash(log);
    }
  }
});

/**
 * Calculate SHA-256 hash for audit log entry
 */
function calculateHash(log) {
  const data = {
    sequence: log.sequence,
    userId: log.userId,
    eventType: log.eventType,
    resource: log.resource,
    action: log.action,
    status: log.status,
    timestamp: log.timestamp,
    previousHash: log.previousHash,
    details: log.details
  };

  const dataString = JSON.stringify(data);
  return crypto.createHash('sha256').update(dataString).digest('hex');
}

/**
 * Verify integrity of audit log chain
 */
AuditLog.verifyChainIntegrity = async function(startSequence = 1, endSequence = null) {
  const whereClause = {
    sequence: { [Op.gte]: startSequence }
  };

  if (endSequence) {
    whereClause.sequence[Op.lte] = endSequence;
  }

  const logs = await AuditLog.findAll({
    where: whereClause,
    order: [['sequence', 'ASC']]
  });

  const violations = [];

  for (let i = 0; i < logs.length; i++) {
    const log = logs[i];
    
    // Verify hash
    const expectedHash = calculateHash(log);
    if (log.currentHash !== expectedHash) {
      violations.push({
        sequence: log.sequence,
        type: 'hash_mismatch',
        message: 'Entry hash does not match calculated hash'
      });
    }

    // Verify chain link
    if (i > 0) {
      const previousLog = logs[i - 1];
      if (log.previousHash !== previousLog.currentHash) {
        violations.push({
          sequence: log.sequence,
          type: 'chain_break',
          message: 'Previous hash does not match expected value'
        });
      }
    }
  }

  return {
    isValid: violations.length === 0,
    violations,
    entriesChecked: logs.length
  };
};

module.exports = AuditLog;
