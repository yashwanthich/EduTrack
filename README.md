# EduTrack – Smart Student Management System

EduTrack is a full-stack web application designed to manage student records, courses, and user access through role-based authentication.

## Live Demo
- Frontend: https://edu-track-brown-five.vercel.app/
- Backend: https://edutrack-backend-1ovp.onrender.com

## GitHub Repository
https://github.com/yashwanthich/EduTrack

## Features
- Student management dashboard
- Add, view, edit, and delete student records (Admin)
- Search student records
- Course distribution overview
- Recent student records
- Admin and Employee authentication
- Read-only Demo Login
- Role-based access control

## Technologies Used

**Frontend:** React.js, Vite, HTML, CSS, JavaScript

**Backend:** Node.js, Express.js, REST APIs, JWT

**Database:** TiDB Cloud (MySQL compatible)

**Deployment:** Vercel, Render

## User Roles

| Role | Access |
|---|---|
| Admin | Full student management |
| Employee | View student records |
| Demo | Read-only access |

## Project Architecture

1. React frontend provides the user interface.
2. Express backend handles API requests.
3. JWT authentication manages user access.
4. TiDB Cloud stores application data.
5. Vercel and Render host the application.

## Local Installation

### 1. Clone the repository

```bash
git clone https://github.com/yashwanthich/EduTrack.git
cd EduTrack
```

### 2. Backend setup

```bash
cd backend
npm install
npm start
```

Configure your database credentials and JWT secret in a local `.env` file.

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL=http://localhost:5000` in the frontend environment.

## Deployment

- Frontend: Vercel
- Backend: Render
- Database: TiDB Cloud

## Author

**CH Yashwanthi Naga Sai**

B.Tech – Artificial Intelligence and Machine Learning

Project: EduTrack – Smart Student Management System
