# UniSpider Backend Setup Guide

## ✅ PostgreSQL Configuration Complete!

Your UniSpider backend is now configured to work with PostgreSQL on Windows.

## 🔧 What We Fixed

1. **Database Connection**: Changed from MySQL to PostgreSQL
2. **Environment Configuration**: Updated `.env` with correct PostgreSQL settings
3. **Schema Issues**: Fixed table naming conflicts between models and PostgreSQL
4. **JSON Queries**: Replaced MySQL `JSON_CONTAINS` with PostgreSQL JSONB operators (`@>`)
5. **SQL Functions**: Changed `RAND()` to `RANDOM()` for PostgreSQL compatibility
6. **Model Indexes**: Fixed camelCase field names in indexes to snake_case
7. **Demo Data**: Enhanced demo user credentials for testing

## 🔗 Database Connection Details

```
Database: PostgreSQL
Host: localhost
Port: 5432
Database: ubispider_db
Username: postgres
Password: root
```

## 🚀 Quick Start

1. **Start the server:**
   ```bash
   npm start
   ```

2. **Or test connectivity first:**
   ```bash
   node test-server.js
   ```

## 🔐 Demo Credentials

Once the server starts successfully, you can use these demo accounts:

### 👑 Admin Account
- **Email:** `admin@unispider.com`
- **Password:** `123456`

### 🎓 Faculty Accounts
- **Principal:** `principal@unispider.com` / `123456`
- **HOD CSE:** `hod.cse@unispider.com` / `123456`  
- **Regular Faculty:** `faculty@unispider.com` / `123456`

### 👨‍🎓 Student Accounts
- **CSE Final Year:** `student@unispider.com` / `123456`
- **CSE 2nd Year:** `student2@unispider.com` / `123456`
- **AIDS 3rd Year:** `aids.student@unispider.com` / `123456`
- **Mechanical (with Backlog):** `mech.student@unispider.com` / `123456`

## 📚 API Testing

### Login Endpoint
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@unispider.com",
  "password": "123456"
}
```

### Example with curl:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@unispider.com", "password": "123456"}'
```

## 🗄️ Database Features

- **Universities:** Alard University with complete details
- **Departments:** CSE, AIDS, Mechanical, Cyber Security
- **Users:** Diverse set of admin, faculty, and student accounts
- **Subjects & Schedules:** Sample academic data
- **Fee Structure:** Complete payment tracking system
- **Job Portal:** Placement and internship management

## 🛠️ Troubleshooting

### If server fails to start:
1. Ensure PostgreSQL is running on port 5432
2. Verify password for postgres user is "root"
3. Check if database "ubispider_db" exists

### Database connection issues:
```bash
# Test PostgreSQL connection manually
psql -U postgres -d ubispider_db
```

### Reset database (if needed):
```bash
# Drop and recreate database
psql -U postgres -c "DROP DATABASE IF EXISTS ubispider_db; CREATE DATABASE ubispider_db;"
```

### JSONB Query Issues:
If you see errors about `JSON_CONTAINS` function not found:
```bash
# Test JSONB functionality
node test-jsonb.js
```
This means MySQL-specific functions are being used instead of PostgreSQL JSONB operators.

## 🌟 Next Steps

1. Start the server with `npm start`
2. Test login with demo credentials
3. Explore the API endpoints
4. Customize the application for your needs

## 📞 Support

If you encounter any issues:
1. Check the server logs for detailed error messages
2. Verify PostgreSQL service is running
3. Ensure all environment variables are set correctly
4. Use `node test-server.js` to diagnose connection issues

---

**✅ Your UniSpider backend is ready to use with PostgreSQL!** 🎉
