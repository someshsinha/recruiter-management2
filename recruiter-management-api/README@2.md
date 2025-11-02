# Recruiter Management API

## Overview
The Recruiter Management API is a secure and scalable RESTful API built with Node.js and Express.js. It is designed to facilitate the management of recruiters and candidates, providing functionalities for user authentication, job management, and application handling.

## Features
- User authentication for both recruiters and candidates
- CRUD operations for job adverts
- Profile management for candidates
- Application handling for job applications
- Error handling middleware
- Logging utility
- Pagination utility for database queries

## different modules
- configuration and database
- authentication system(register login for both types of users)
- prefile management
- job management
- application system
- email verification

## Project Structure
```
recruiter-management-api/
│
├── src/
│   ├── config/
│   │   ├── db.js
│   │   ├── multer.js
│   │   └── index.js (optional)
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── profile.controller.js
│   │   ├── job.controller.js
│   │   ├── client.controller.js
│   │   └── application.controller.js   ✅
│   │
│   ├── middleware/
│   │   └── auth.middleware.js
│   │
│   ├── models/
│   │   ├── user.model.js
│   │   ├── job.model.js
│   │   ├── client.model.js
│   │   ├── profile.model.js
│   │   ├── application.model.js        ✅
│   │   └── ats_score_history.model.js  ✅
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── profile.routes.js
│   │   ├── client.routes.js
│   │   ├── job.routes.js
│   │   └── application.routes.js       ✅
│   │
│   ├── services/
│   │   ├── email.service.js            ✅
│   │   ├── application.service.js      ✅
│   │   ├── ats.service.js              ✅
│   │   └── (optional others)
│   │
│   ├── utils/
│   │   └── sendEmail.js  (for Brevo verification)
│   │
│   ├── validators/
│   │   └── application.validator.js    ✅
│   │
│   ├── index.js                        ✅ main entry
│   └── app.js / server.js (if separated)
│
├── .env
├── package.json
└── README.md



## Installation
1. Clone the repository:
   ```
   git clone <repository-url>
   ```
2. Navigate to the project directory:
   ```
   cd recruiter-management-api
   ```
3. Install the dependencies:
   ```
   npm install
   ```

## Configuration
- Create a `.env` file in the root directory based on the `.env.example` file.
- Set up your database connection details in the `.env` file.

## Running the Application
To start the application, run:
```
npm start
```

## API Documentation
Refer to the individual route files in the `src/routes` directory for detailed API endpoint documentation.

## Testing
To run the tests, use:
```
npm test
```

## License
This project is licensed under the MIT License.