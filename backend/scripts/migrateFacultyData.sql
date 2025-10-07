-- Migration script to move faculty data from users table to faculty_auth table
-- This ensures faculty authentication is properly separated

USE unispider_db;

-- Insert faculty data from users table into faculty_auth table
INSERT INTO faculty_auth (
    faculty_id,
    email,
    employee_id,
    password,
    temp_password,
    must_change_password,
    faculty_role,
    university_id,
    department_id,
    is_active,
    can_manage_faculty,
    assigned_departments,
    password_changed_at,
    created_at,
    updated_at
)
SELECT 
    u.id as faculty_id,
    u.email,
    COALESCE(u.employee_id, CONCAT('FAC-', YEAR(NOW()), '-', LPAD(u.id, 3, '0'))) as employee_id,
    u.password,
    u.temp_password,
    COALESCE(u.must_change_password, 0),
    COALESCE(u.faculty_role, 'faculty'),
    u.university_id,
    u.department_id,
    COALESCE(u.is_active, 1),
    COALESCE(u.can_manage_faculty, 0),
    u.assigned_departments,
    NOW() as password_changed_at,
    u.created_at,
    u.updated_at
FROM users u 
WHERE u.user_type = 'faculty'
AND NOT EXISTS (
    SELECT 1 FROM faculty_auth fa 
    WHERE fa.faculty_id = u.id
);

-- Update faculty users in users table to remove sensitive data
-- We'll keep the basic user info but clear authentication-specific fields
-- Use placeholder values for NOT NULL fields
UPDATE users 
SET 
    password = 'MIGRATED_TO_FACULTY_AUTH',
    temp_password = NULL,
    must_change_password = 0,
    reset_password_token = NULL,
    reset_password_expires = NULL
WHERE user_type = 'faculty';

-- Mark these users with a comment in the password field to indicate migration
-- The user_type remains 'faculty' but password indicates migration

-- Display migration results
SELECT 
    'Faculty Migration Complete' as status,
    COUNT(*) as migrated_faculty_count 
FROM faculty_auth;

-- Show the migrated data
SELECT 
    fa.id,
    fa.faculty_id,
    fa.email,
    fa.employee_id,
    fa.faculty_role,
    CONCAT(u.first_name, ' ', u.last_name) as faculty_name,
    fa.is_active
FROM faculty_auth fa
LEFT JOIN users u ON fa.faculty_id = u.id
ORDER BY fa.id;