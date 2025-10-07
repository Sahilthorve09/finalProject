const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const BonafideCertificate = sequelize.define('BonafideCertificate', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    certificateNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    requestId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'notifications',
        key: 'id'
      },
      comment: 'Related query/notification ID that triggered this certificate'
    },
    status: {
      type: DataTypes.ENUM('pending', 'generated', 'downloaded'),
      defaultValue: 'generated'
    },
    purpose: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'General Purpose'
    },
    issueDate: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    academicYear: {
      type: DataTypes.STRING,
      allowNull: true
    },
    financialYear: {
      type: DataTypes.STRING,
      allowNull: true
    },
    class: {
      type: DataTypes.STRING,
      allowNull: true
    },
    course: {
      type: DataTypes.STRING,
      allowNull: true
    },
    issuedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'Admin/Faculty who issued the certificate'
    },
    certificateData: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Complete certificate data for regeneration'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'bonafide_certificates',
    timestamps: true,
    underscored: true
  });

  BonafideCertificate.associate = (models) => {
    // Student who requested the certificate
    BonafideCertificate.belongsTo(models.User, {
      foreignKey: 'studentId',
      as: 'student'
    });

    // Admin/Faculty who issued the certificate
    BonafideCertificate.belongsTo(models.User, {
      foreignKey: 'issuedBy',
      as: 'issuer'
    });

    // Related notification/query
    BonafideCertificate.belongsTo(models.Notification, {
      foreignKey: 'requestId',
      as: 'request'
    });
  };

  return BonafideCertificate;
};
