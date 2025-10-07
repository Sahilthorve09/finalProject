const cron = require('node-cron');
const BonafideCleanupService = require('./bonafideCleanupService');

class SchedulerService {
    constructor() {
        this.bonafideCleanup = new BonafideCleanupService();
        this.tasks = [];
    }

    /**
     * Initialize and start all scheduled tasks
     */
    async initialize() {
        try {
            console.log('📅 Initializing scheduler service...');

            // Schedule bonafide certificate cleanup to run daily at 2:00 AM
            const cleanupTask = cron.schedule('0 2 * * *', async () => {
                console.log('⏰ Running scheduled bonafide certificate cleanup...');
                try {
                    const results = await this.bonafideCleanup.cleanup();
                    console.log('📊 Scheduled cleanup results:', results);
                } catch (error) {
                    console.error('❌ Scheduled cleanup failed:', error.message);
                }
            }, {
                scheduled: false, // Don't start automatically
                timezone: 'UTC'
            });

            this.tasks.push({
                name: 'bonafide-cleanup',
                task: cleanupTask,
                schedule: '0 2 * * *',
                description: 'Daily bonafide certificate cleanup at 2:00 AM UTC'
            });

            // Run initial cleanup on startup (after 30 seconds delay to ensure DB is ready)
            setTimeout(async () => {
                console.log('🚀 Running initial bonafide certificate cleanup on startup...');
                try {
                    const results = await this.bonafideCleanup.cleanup();
                    console.log('📊 Initial cleanup results:', results);
                } catch (error) {
                    console.error('❌ Initial cleanup failed:', error.message);
                }
            }, 30000); // 30 second delay

            // Start all scheduled tasks
            this.startAllTasks();

            console.log('✅ Scheduler service initialized successfully');
            console.log('📋 Scheduled tasks:');
            this.tasks.forEach(task => {
                console.log(`  - ${task.name}: ${task.description}`);
            });

        } catch (error) {
            console.error('❌ Failed to initialize scheduler service:', error.message);
        }
    }

    /**
     * Start all scheduled tasks
     */
    startAllTasks() {
        this.tasks.forEach(taskInfo => {
            try {
                taskInfo.task.start();
                console.log(`⚡ Started scheduled task: ${taskInfo.name}`);
            } catch (error) {
                console.error(`❌ Failed to start task ${taskInfo.name}:`, error.message);
            }
        });
    }

    /**
     * Stop all scheduled tasks
     */
    stopAllTasks() {
        this.tasks.forEach(taskInfo => {
            try {
                taskInfo.task.stop();
                console.log(`⏹️  Stopped scheduled task: ${taskInfo.name}`);
            } catch (error) {
                console.error(`❌ Failed to stop task ${taskInfo.name}:`, error.message);
            }
        });
    }

    /**
     * Get status of all scheduled tasks
     * @returns {Array} Array of task status objects
     */
    getTasksStatus() {
        return this.tasks.map(taskInfo => ({
            name: taskInfo.name,
            schedule: taskInfo.schedule,
            description: taskInfo.description,
            running: taskInfo.task.running || false
        }));
    }

    /**
     * Manually trigger bonafide cleanup (for admin use)
     * @returns {Object} Cleanup results
     */
    async triggerBonafideCleanup() {
        console.log('🔧 Manually triggering bonafide certificate cleanup...');
        try {
            const results = await this.bonafideCleanup.cleanup();
            console.log('📊 Manual cleanup results:', results);
            return results;
        } catch (error) {
            console.error('❌ Manual cleanup failed:', error.message);
            throw error;
        }
    }

    /**
     * Get preview of what would be cleaned up
     * @returns {Object} Cleanup preview
     */
    async getBonafideCleanupPreview() {
        try {
            return await this.bonafideCleanup.getCleanupPreview();
        } catch (error) {
            console.error('❌ Failed to get cleanup preview:', error.message);
            throw error;
        }
    }

    /**
     * Force cleanup all inactive certificates
     * @returns {Object} Cleanup results
     */
    async forceCleanupAll() {
        console.log('🚨 Force cleanup triggered...');
        try {
            const results = await this.bonafideCleanup.forceCleanupAll();
            console.log('📊 Force cleanup results:', results);
            return results;
        } catch (error) {
            console.error('❌ Force cleanup failed:', error.message);
            throw error;
        }
    }

    /**
     * Gracefully shutdown the scheduler service
     */
    async shutdown() {
        console.log('🛑 Shutting down scheduler service...');
        this.stopAllTasks();
        console.log('✅ Scheduler service stopped');
    }
}

module.exports = SchedulerService;
