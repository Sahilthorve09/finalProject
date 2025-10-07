-- Create database if it doesn't exist
SELECT 'CREATE DATABASE unispider_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'unispider_db')\gexec

-- Create user if it doesn't exist (this will fail gracefully if user exists)
DO
$do$
BEGIN
   IF NOT EXISTS (
      SELECT FROM pg_catalog.pg_roles
      WHERE  rolname = 'postgres') THEN
      CREATE ROLE postgres LOGIN PASSWORD 'postgres';
   END IF;
END
$do$;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE unispider_db TO postgres;
