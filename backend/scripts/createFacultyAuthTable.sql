-- Create Faculty Authentication Table in unispider_db database
-- This replaces the separate faculty_auth_db database approach

USE unispider_db;

-- Drop table if exists (for clean migration)
DROP TABLE IF EXISTS faculty_auth;

-- Create the faculty authentication table
CREATE TABLE faculty_auth (
    id INT PRIMARY KEY AUTO_INCREMENT,
    faculty_id INT NOT NULL UNIQUE COMMENT 'Reference to faculty ID from main database',
    email VARCHAR(255) NOT NULL UNIQUE COMMENT 'Faculty email for authentication',
    employee_id VARCHAR(100) NOT NULL UNIQUE COMMENT 'Unique employee ID for faculty',
    password VARCHAR(255) NOT NULL COMMENT 'Encrypted password',
    temp_password VARCHAR(255) NULL COMMENT 'Temporary password for first login',
    must_change_password BOOLEAN DEFAULT FALSE COMMENT 'Force password change on next login',
    faculty_role ENUM('principal', 'hod', 'faculty') NOT NULL COMMENT 'Faculty hierarchy role',
    university_id INT NULL COMMENT 'Reference to university ID',
    department_id INT NULL COMMENT 'Reference to department ID',
    is_active BOOLEAN DEFAULT TRUE COMMENT 'Whether the faculty account is active',
    is_locked BOOLEAN DEFAULT FALSE COMMENT 'Whether the account is locked due to failed attempts',
    lockout_until DATETIME NULL COMMENT 'Account lockout expiry time',
    failed_login_attempts INT DEFAULT 0 COMMENT 'Number of consecutive failed login attempts',
    max_failed_attempts INT DEFAULT 5 COMMENT 'Maximum allowed failed attempts before lockout',
    lockout_duration_minutes INT DEFAULT 30 COMMENT 'Lockout duration in minutes',
    last_login DATETIME NULL COMMENT 'Last successful login timestamp',
    last_login_ip VARCHAR(45) NULL COMMENT 'IP address of last login',
    last_failed_login DATETIME NULL COMMENT 'Last failed login attempt timestamp',
    last_failed_login_ip VARCHAR(45) NULL COMMENT 'IP address of last failed login attempt',
    password_changed_at DATETIME NULL COMMENT 'When the password was last changed',
    reset_password_token VARCHAR(255) NULL COMMENT 'Token for password reset',
    reset_password_expires DATETIME NULL COMMENT 'Password reset token expiry',
    two_factor_enabled BOOLEAN DEFAULT FALSE COMMENT 'Whether two-factor authentication is enabled',
    two_factor_secret VARCHAR(255) NULL COMMENT 'Secret for two-factor authentication',
    session_token VARCHAR(512) NULL COMMENT 'Current active session token',
    session_expires DATETIME NULL COMMENT 'Session expiry timestamp',
    refresh_token VARCHAR(512) NULL COMMENT 'Refresh token for session renewal',
    refresh_token_expires DATETIME NULL COMMENT 'Refresh token expiry timestamp',
    login_history JSON NULL COMMENT 'Array of recent login history with timestamps and IPs',
    permissions JSON NULL COMMENT 'Faculty-specific permissions and access rights',
    assigned_departments JSON NULL COMMENT 'Array of department IDs this faculty can access',
    can_manage_faculty BOOLEAN DEFAULT FALSE COMMENT 'Permission to create/manage other faculty accounts',
    security_questions JSON NULL COMMENT 'Security questions and hashed answers for account recovery',
    audit_log JSON NULL COMMENT 'Log of security-related events for this account',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes for better performance
    INDEX idx_faculty_auth_email (email),
    INDEX idx_faculty_auth_employee_id (employee_id),
    INDEX idx_faculty_auth_faculty_id (faculty_id),
    INDEX idx_faculty_auth_faculty_role (faculty_role),
    INDEX idx_faculty_auth_department_id (department_id),
    INDEX idx_faculty_auth_is_active (is_active),
    INDEX idx_faculty_auth_is_locked (is_locked),
    INDEX idx_faculty_auth_last_login (last_login),
    
    -- Foreign key constraints
    FOREIGN KEY (university_id) REFERENCES universities(id) ON DELETE SET NULL,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create a view for easy faculty data access
CREATE OR REPLACE VIEW faculty_auth_view AS
SELECT 
    fa.id,
    fa.faculty_id,
    fa.email,
    fa.employee_id,
    fa.faculty_role,
    fa.is_active,
    fa.is_locked,
    fa.last_login,
    fa.failed_login_attempts,
    u.first_name,
    u.last_name,
    d.name as department_name,
    un.name as university_name
FROM faculty_auth fa
LEFT JOIN users u ON fa.faculty_id = u.id
LEFT JOIN departments d ON fa.department_id = d.id
LEFT JOIN universities un ON fa.university_id = un.id
WHERE fa.is_active = TRUE;

-- Grant appropriate permissions (adjust as needed for your setup)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON faculty_auth TO 'your_app_user'@'localhost';
-- GRANT SELECT ON faculty_auth_view TO 'your_app_user'@'localhost';

SELECT 'Faculty authentication table created successfully in unispider_db!' as status;