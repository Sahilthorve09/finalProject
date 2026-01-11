# UniSpider University Management System

A comprehensive university management system with role-based access for Students, Faculty, and Admin users.

## Features

- **Multi-role Authentication**: Students, Faculty, and Admin dashboards
- **Student Portal**: Course enrollment, fee management, attendance tracking
- **Faculty Portal**: Student management, assignment grading, attendance marking
- **Admin Portal**: University management, user administration, system configuration
- **Payment System**: Online fee payment with payment history
- **Attendance System**: QR code-based attendance for students and faculty
- **Document Management**: File upload and management system
- **Real-time Notifications**: Notification system for all user types

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Zustand
- **Backend**: Node.js, Express.js, Sequelize ORM
- **Database**: PostgreSQL
- **Authentication**: JWT tokens
- **File Storage**: Local file system with multer

## Deployment

This project is configured for deployment on Vercel with the following setup:

- Frontend: Static build served from `/frontend/dist`
- Backend: Serverless functions for API endpoints
- Database: PostgreSQL (configure in environment variables)

## Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DB_HOST=your-db-host
DB_PORT=5432
DB_NAME=unispider_db
DB_USER=your-db-user
DB_PASSWORD=your-db-password

# JWT
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRES_IN=24h

# Server
PORT=3000
NODE_ENV=production
FRONTEND_URL=https://your-frontend-url.vercel.app
```

## Build & Deploy

1. Install dependencies:
```bash
npm install
cd frontend && npm install
cd ../backend && npm install
```

2. Build the frontend:
```bash
npm run build
```

3. Deploy to Vercel:
```bash
npm run deploy
```

## Development

Run both frontend and backend in development mode:
```bash
npm run dev
```

This will start:
- Frontend on http://localhost:5173
- Backend on http://localhost:3000