require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const { sequelize } = require('../config/database');
const { AttendanceSession } = require('../models');

(async () => {
  try {
    console.log('Authenticating to DB...');
    await sequelize.authenticate();
    console.log('DB connected. Creating table if missing...');

    // Create or alter attendance_sessions table
    await AttendanceSession.sync({ alter: true });

    console.log('✅ attendance_sessions table is ready.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to sync attendance_sessions:', err.message);
    process.exit(1);
  }
})();
