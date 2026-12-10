# SpaceMatch – AI Prompts Documentation

## 1. Project Overview

**Project Name:** SpaceMatch – Commercial Space Recommendation Platform

**Purpose:** To develop a full-stack web application that helps users find and compare suitable commercial spaces based on their business requirements, budget, location, size, facilities and rental duration.

This document describes the major AI-assisted development tasks and prompt summaries used during the development of SpaceMatch.

## 2. Note on Prompt Accuracy

The following entries are reconstructed summaries of the AI instructions and development tasks based on the available project-development conversation history. They are not claimed to be verbatim copies of every original prompt.

## 3. AI Prompts and Development Tasks

### Prompt 01: Initial Full-Stack Project Development

**Objective:** Establish the overall project architecture and develop the SpaceMatch application.

**Prompt Summary:**

Develop a full-stack commercial-space recommendation platform named SpaceMatch using:

- React and Vite for the frontend.
- Node.js and Express.js for the backend.
- PostgreSQL and Prisma ORM for database management.
- Python and FastAPI for the AI recommendation service.
- JWT and bcrypt for authentication and password security.

The application should support renter, owner and administrator roles, with role-based dashboards, space exploration, booking management, property listing management and administrative functions.

**Expected Output:** A structured full-stack application with separate frontend, backend and AI-service components.

### Prompt 02: Frontend Development

**Objective:** Develop the user interface and frontend components.

**Prompt Summary:**

Create a responsive React-based interface for SpaceMatch using Vite. Implement the main application pages, reusable components, navigation, authentication interface, space exploration, booking pages, user profiles and role-based dashboards.

**Main Components:**
- App.jsx
- Layout.jsx
- SpaceCard.jsx
- UI.jsx
- AuthPage.jsx
- Explore.jsx
- Bookings.jsx
- OwnerDashboard.jsx
- AdminDashboard.jsx
- Profile.jsx

**Expected Output:** A functional frontend connected to the backend API.

### Prompt 03: Backend and REST API Development

**Objective:** Implement backend functionality and API endpoints.

**Prompt Summary:**

Develop an Express.js REST API to manage user authentication, commercial-space listings, user profiles, booking operations and administrative functions. Integrate Prisma ORM with PostgreSQL and implement appropriate request validation, error handling and protected routes.

**Expected Output:** A backend service supporting the application's major operations.

### Prompt 04: Database and Prisma Integration

**Objective:** Design and integrate the database.

**Prompt Summary:**

Use PostgreSQL with Prisma ORM to organise the application's data models and relationships. Implement database operations for users, spaces and bookings. Configure database connectivity, schema generation and database seeding.

**Expected Output:** A working database integration supporting the backend functionality.

### Prompt 05: Authentication and Registration Debugging

**Objective:** Identify and resolve registration-related backend issues.

**Prompt Summary:**

Inspect the user registration and login implementation, identify incorrect Prisma user-creation fields and response-handling issues, and correct the registration logic.

**Recorded debugging changes included:**
- Correcting the user creation data fields.
- Using the validated input values for name, email and role.
- Removing an incorrect extra status argument.
- Returning the authentication token and public user information in the response.
- Investigating duplicate email errors caused by Prisma's unique email constraint.

**Expected Output:** Correct registration and login request handling.

### Prompt 06: AI Recommendation Service

**Objective:** Develop an intelligent commercial-space recommendation mechanism.

**Prompt Summary:**

Create a Python FastAPI recommendation service that ranks available commercial spaces according to user preferences. Use weighted multi-criteria scoring and TF-IDF cosine similarity to evaluate the relevance of space descriptions and user queries.

**Implemented scoring weights:**

| Criteria | Weight |
|---|---:|
| Location | 20% |
| Budget | 25% |
| Business suitability | 20% |
| Size | 15% |
| Facilities | 15% |
| Duration | 5% |
| **Total** | **100%** |

**Expected Output:** Ranked commercial-space recommendations with match scores, scoring breakdowns and explanations.

### Prompt 07: Frontend and Backend Integration

**Objective:** Connect the frontend with the backend and recommendation service.

**Prompt Summary:**

Integrate the React frontend with the Express REST API and connect the recommendation functionality to the Python FastAPI service. Configure API URLs, environment variables, request handling and service communication.

**Expected Output:** A connected application in which frontend requests can communicate with the backend and recommendation service.

### Prompt 08: Testing and Debugging

**Objective:** Verify the main application functions and resolve development issues.

**Prompt Summary:**

Check the application services, inspect API responses, test the recommendation endpoint with sample preferences and commercial-space data, and investigate errors occurring during development.

**Testing activities included:**
- Backend health endpoint verification.
- AI recommendation service health verification.
- Recommendation API testing through Swagger UI.
- Inspection of HTTP response codes and recommendation results.
- Investigation of registration and database errors.

**Recorded recommendation test:** A sample request using Savar as the location returned HTTP 200. The top-ranked result was `space-2`, with a match score of 99 and semantic similarity of 0.852.

### Prompt 09: Project Documentation and GitHub Preparation

**Objective:** Organise the project and prepare it for submission.

**Prompt Summary:**

Review the project structure, prepare project documentation, organise the source code, ensure environment secrets are excluded from version control and prepare the project for GitHub submission.

**Expected Output:**
- Project README.
- Setup instructions.
- AI prompt documentation.
- Organised source-code repository.
- GitHub version-control history.

## 4. Tools and Technologies Used

| Area | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| AI Service | Python, FastAPI |
| Recommendation | TF-IDF, Cosine Similarity |
| Authentication | JWT, bcrypt |
| API Testing | Swagger UI |
| Version Control | Git, GitHub |
| Development Environment | Visual Studio Code |

## 5. Role of AI in Development

AI assistance was used during project planning, code generation, debugging, implementation guidance, API integration and documentation preparation.

The project source code, configuration and application behaviour were developed and checked through the development environment. AI-generated suggestions were reviewed during implementation.

## 6. Current Development and Testing Status

The project has been developed as a full-stack application with separate frontend, backend and AI-service components.

The backend health endpoint and AI recommendation endpoint have been checked. A sample recommendation request returned a successful response.

The project has been uploaded to GitHub. Further testing, code review and demonstration preparation may be required.

## 7. GitHub Repository

**Repository:** SpaceMatch-Capstone

**URL:** https://github.com/niloy2305341582-cloud/SpaceMatch-Capstone

**Branch:** main

---

**Documentation Purpose:** To provide a transparent record of the major AI-assisted development activities and technical tasks involved in building the SpaceMatch capstone project.