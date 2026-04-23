# Cartly Backend Implementation Plan

To clarify a quick point: The backend we are building will sit on a server (or in the cloud), not on the phone itself. The mobile app (whether it's Android MVP or an iOS app later) will simply send HTTP requests over the internet to this backend. 

Because of this, **Python (FastAPI)** is an absolutely perfect, highly performant, and modern choice. It doesn't need to "convert" to an iPhone app; both Android and iPhones can talk to it seamlessly.

Here is the proposed step-by-step implementation plan for the Cartly backend.

## 1. Project Initialization & Architecture Setup
*   **Create Project Structure**: Scaffold a new Python project using FastAPI.
*   **Dependency Management**: Use bare `pip` and a `requirements.txt` to manage packages (`fastapi`, `uvicorn`, `sqlalchemy`, `alembic`, `psycopg2-binary`, `geoalchemy2`, `python-jose`, `passlib`, `python-multipart`, `google-genai`).
*   **Environment Configuration**: Set up `.env` for database credentials, JWT secrets, and the `GEMINI_API_KEY`.

## 2. Database & Data Models
*   **PostgreSQL + PostGIS**: Establish the database connection using SQLAlchemy. We will use GeoAlchemy2 to support the `Point(lat/long)` geographic types required for the location matching.
*   **Alembic Migrations**: Initialize Alembic to track and apply database structure changes over time.
*   **Define ORM Models**: Write the Python classes representing the entities defined in `Cartly Specs.md`:
    *   `User`
    *   `Store`
    *   `Product`
    *   `Pricing`
    *   `ScanHistory`
    *   `ScanItem`

## 3. Authentication & User API
*   **Implicit Authentication**: Implement a single entry point for device-based authentication. We will drop password hashing dependencies (no `passlib` needed).
*   **JWT Token Generation**: Implement functions to create and verify JSON Web Tokens (JWT) using the `device_id` as the identity payload.
*   **Auth Endpoints**:
    *   `POST /auth/device-login`: Accept a `device_id`. Create a user if they are new, return a session JWT.
*   **User Endpoints**:
    *   `GET /user/profile`: Retrieve user details (protected by JWT).
    *   `PATCH /user/settings`: Update location and primary store (protected by JWT).

## 4. External Integrations (Gemini API)
*   **Image Handling Service**: Build the service to accept `multipart/form-data` image uploads, validate PNG/JPG types, and format them as base64.
*   **Gemini Service**: Implement the actual call to the Google Gemini API using the exact system prompt and configuration defined in Section 6 of the specs. Handle the parsing of the JSON array response and defined error conditions.

## 5. Core Business Logic & Endpoints
*   **Pricing & Store Endpoints**:
    *   `GET /stores/nearby`: Use PostGIS spatial queries (e.g., `ST_DWithin`) to find stores near the user's location.
    *   `GET /flyer/{price_id}`
*   **Scanning Pipeline (`POST /scan/upload`)**:
    *   Wire together the endpoint: Accept Image -> Send to Gemini Service -> Parse Items.
    *   Implement the **Fuzzy Match Logic**: Look up the returned item strings against the `Product` table.
    *   Implement the **Price Match Logic**: For matched items, query the `Pricing` table, filter by nearby stores, and return the best available price.
*   **Scan History Endpoints**:
    *   `GET /scan/history`
    *   `GET /scan/{scan_id}`

## User Review Required

> [!IMPORTANT]
> **Database Requirement**: This stack requires a running instance of **PostgreSQL** with the **PostGIS** extension installed locally on your machine for us to test the location-based queries. 
> *Do you already have Postgres installed, or would you like me to set it up using Docker?*

> [!NOTE]
> **Fuzzy Matching**: For matching Gemini's output (e.g., "apples") to your `Products` database, we can use simple SQL `ILIKE` for the MVP, or integrate a library like `thefuzz` for more robust string similarity matching. We will start with a basic SQL query and expand if needed.

## Open Questions
1. **Local Database Strategy**: Should we use Docker to run the PostgreSQL/PostGIS database, or do you have a local installation/cloud instance you want to connect to? (Docker is highly recommended for an easy setup).
2. **Directory Structure**: I will create a `backend` folder inside `THE-BEST-PROJECT-EVER` for this Python code. Does that work for you?

## Verification Plan
*   **Unit/Integration Tests**: We can write tests using `pytest` and `httpx` to ping the auth endpoints and the database logic.
*   **Manual Testing**: We will use Swagger UI (which FastAPI generates automatically at `/docs`) to manually test creating users, uploading sample cart photos, and verifying the Gemini response logic.
