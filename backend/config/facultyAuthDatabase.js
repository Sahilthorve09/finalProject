const { Sequelize } = require('sequelize');
require('dotenv').config();

const useAuthUrl = !!process.env.FACULTY_AUTH_DATABASE_URL;
const sslEnabled = String(process.env.FACULTY_AUTH_DB_SSL || process.env.DB_SSL || '').toLowerCase() === 'true';

const commonOptions = {
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: { max: 15, min: 5, acquire: 60000, idle: 20000 },
  define: { timestamps: true, underscored: true },
};

const facultyAuthSequelize = useAuthUrl
  ? new Sequelize(process.env.FACULTY_AUTH_DATABASE_URL, {
      ...commonOptions,
      dialectOptions: sslEnabled
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : undefined,
    })
  : new Sequelize(
      process.env.FACULTY_AUTH_DB_NAME,
      process.env.FACULTY_AUTH_DB_USER,
      process.env.FACULTY_AUTH_DB_PASSWORD,
      {
        host: process.env.FACULTY_AUTH_DB_HOST,
        port: process.env.FACULTY_AUTH_DB_PORT,
        ...commonOptions,
        dialectOptions: sslEnabled
          ? { ssl: { require: true, rejectUnauthorized: false } }
          : undefined,
      }
    );

// Test the faculty authentication database connection
const testFacultyAuthConnection = async () => {
  try {
    await facultyAuthSequelize.authenticate();
    console.log('✅ Faculty Authentication Database connection established successfully.');
  } catch (error) {
    console.error('❌ Unable to connect to the faculty authentication database:', error.message);
    process.exit(1);
  }
};

// Sync faculty authentication database
const syncFacultyAuthDatabase = async () => {
  try {
    await facultyAuthSequelize.sync({ alter: true });
    console.log('✅ Faculty Authentication Database synced successfully.');
  } catch (error) {
    console.error('❌ Error syncing faculty authentication database:', error.message);
    throw error;
  }
};

module.exports = {
  facultyAuthSequelize,
  testFacultyAuthConnection,
  syncFacultyAuthDatabase,
};