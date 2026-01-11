const { Sequelize } = require('sequelize');
require('dotenv').config();

const useUrl = !!process.env.DATABASE_URL;
const sslEnabled = String(process.env.DB_SSL || '').toLowerCase() === 'true';

const commonOptions = {
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: { max: 30, min: 5, acquire: 60000, idle: 20000 },
  define: { timestamps: true, underscored: true },
};

const sequelize = useUrl
  ? new Sequelize(process.env.DATABASE_URL, {
      ...commonOptions,
      dialectOptions: sslEnabled
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : undefined,
    })
  : new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      ...commonOptions,
      dialectOptions: sslEnabled
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : undefined,
    });

// Test the connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established successfully.');
  } catch (error) {
    console.error('❌ Unable to connect to the database:', error.message);
    process.exit(1);
  }
};

module.exports = {
  sequelize,
  testConnection,
};
