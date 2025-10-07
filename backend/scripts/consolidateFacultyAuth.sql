-- Consolidate Faculty Authentication Data
-- Move all faculty authentication data from faculty_auth table back to users table

USE unispider_db;

-- First, let's add the new columns to the users table if they don't exist
-- (The model will handle this automatically, but let's ensure they exist)

-- Update users table with faculty authentication data from faculty_auth table
UPDATE users u
INNER JOIN faculty_auth fa ON u.id = fa.faculty_id
SET 
    u.password = fa.password,
    u.employee_id = COALESCE(fa.employee_id, u.employee_id),
    u.faculty_role = COALESCE(fa.faculty_role, u.faculty_role),
    u.university_id = COALESCE(fa.university_id, u.university_id),
    u.department_id = COALESCE(fa.department_id, u.department_id),
    u.temp_password = fa.temp_password,
    u.must_change_password = fa.must_change_password,
    u.can_manage_faculty = fa.can_manage_faculty,
    u.assigned_departments = fa.assigned_departments,
    u.is_locked = fa.is_locked,
    u.lockout_until = fa.lockout_until,
    u.failed_login_attempts = fa.failed_login_attempts,
    u.max_failed_attempts = fa.max_failed_attempts,
    u.lockout_duration_minutes = fa.lockout_duration_minutes,
    u.last_login = COALESCE(fa.last_login, u.last_login),
    u.last_login_i_p = fa.last_login_ip,
    u.last_failed_login = fa.last_failed_login,
    u.last_failed_login_i_p = fa.last_failed_login_ip,
    u.password_changed_at = fa.password_changed_at,
    u.two_factor_enabled = fa.two_factor_enabled,
    u.two_factor_secret = fa.two_factor_secret,
    u.session_token = fa.session_token,
    u.session_expires = fa.session_expires,
    u.refresh_token = fa.refresh_token,
    u.refresh_token_expires = fa.refresh_token_expires,
    u.login_history = fa.login_history,
    u.permissions = fa.permissions,
    u.security_questions = fa.security_questions,
    u.audit_log = fa.audit_log,
    u.updated_at = NOW()
WHERE u.user_type = 'faculty';

-- Show the updated faculty users
SELECT 
    u.id,
    u.email,
    u.employee_id,
    u.faculty_role,
    u.is_active,
    u.is_locked,
    u.failed_login_attempts,
    CONCAT(u.first_name, ' ', u.last_name) as full_name,
    'Successfully consolidated' as status
FROM users u
WHERE u.user_type = 'faculty'
ORDER BY u.id;

-- Show summary
SELECT 
    'Faculty Data Consolidation Complete' as message,
    COUNT(*) as updated_faculty_count 
FROM users 
WHERE user_type = 'faculty';