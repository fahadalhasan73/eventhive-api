# EventHive — Event & Ticket Booking API

A modular, role-based **REST API** for creating and discovering events, reserving tickets, managing seat availability, and cancelling bookings. Built with **Node.js, TypeScript, Express 5, and PostgreSQL**, deployed on **Vercel**, with the database hosted on **Neon**.

> **Project type:** Backend REST API (no frontend included)  
> **Assignment:** Programming Hero — Level 2, Batch 8, Assignment 2 (EventHive)  
> **Maintainer:** [@fahadalhasan73](https://github.com/fahadalhasan73)

## Quick Links

| Resource | Link |
| --- | --- |
| Live API | **https://eventhive-api-six.vercel.app/** |
| Health check | https://eventhive-api-six.vercel.app/ |
| Browse events | https://eventhive-api-six.vercel.app/api/v1/events |
| Source code | https://github.com/fahadalhasan73/eventhive-api |
| Assignment specification | https://github.com/Apollo-Level2-Web-Dev/B8A2 |
| Technical interview video | **TODO: Add public Google Drive or unlisted YouTube video URL** |

## Table of Contents

1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [Architecture and Project Structure](#architecture-and-project-structure)
5. [Database Design](#database-design)
6. [Getting Started Locally](#getting-started-locally)
7. [Environment Variables](#environment-variables)
8. [API Authentication and Permissions](#api-authentication-and-permissions)
9. [Complete API Reference](#complete-api-reference)
10. [Business Rules and Data Integrity](#business-rules-and-data-integrity)
11. [Error Handling](#error-handling)
12. [Production Deployment](#production-deployment)
13. [Testing and Verification](#testing-and-verification)
14. [Technical Interview](#technical-interview)
15. [Useful Commands](#useful-commands)

---

## Project Overview

**EventHive** is a backend service for an event-and-ticket-booking platform with two user roles: **`attendee`** and **`organizer`**. Organizers can create and manage their own events; authenticated users can reserve seats for events organized by other accounts. The API tracks seat capacity, ticket prices, booking history, and cancellations in PostgreSQL.

The implementation follows a feature-based, layered architecture:

```text
HTTP request
    |
    v
Express route
    |
    +--> Authentication / authorization middleware (where required)
    +--> Zod request validation (where required)
    |
    v
Controller -> Service (business rules) -> Repository (raw SQL)
                                           |
                                           v
                                     Neon PostgreSQL
    |
    v
Consistent JSON response / centralized error handler
```

All application endpoints use the `/api/v1` prefix. The separate root endpoint (`GET /`) provides a simple API health response.

## Key Features

### Authentication and authorization

- User registration with an `attendee` role by default, or an explicitly selected `organizer` role.
- Password hashing using **bcrypt** (10 salt rounds).
- Login using email and password; successful login returns a signed **JSON Web Token (JWT)**.
- Stateless request authentication using JWT verification in Express middleware.
- Support for both `Authorization: Bearer <token>` and `Authorization: <token>`.
- Role-based access control (**RBAC**) for event creation.
- Resource ownership checks so organizers can modify or delete only their own events.

### Events

- Organizers can create events with title, description, category, date, location, total seats, and price.
- Public event listing and case-insensitive search across event titles and descriptions.
- Public single-event lookup with organizer details.
- Partial updates of eligible event fields.
- Seat availability recalculation when capacity changes.
- Event deletion blocked while confirmed bookings exist; cancelled bookings can be removed by cascade when their event is deleted.

### Bookings

- Authenticated users can book available tickets for other organizers' events.
- Automatic total-price calculation and remaining-seat adjustment.
- Protection against booking an event that has already started.
- Prevention of bookings exceeding available seats.
- Each user can view only their own booking history.
- Booking cancellation restores reserved seats before the event begins.
- Cancellation history is retained unless the associated event is later deleted.
- PostgreSQL transactions and row-level locks coordinate seat-inventory changes.

### Reliability and validation

- **Zod** validates request bodies.
- Parameterized SQL queries (`$1`, `$2`, ...) keep user-provided values separate from SQL statements.
- PostgreSQL `CHECK`, `NOT NULL`, `UNIQUE`, and foreign-key constraints enforce database integrity.
- Centralized `AppError`-based error handling with consistent JSON responses.
- `created_at` and `updated_at` timestamps managed by database defaults and update triggers.

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Runtime | Node.js 24.x | Server-side JavaScript runtime |
| Language | TypeScript (strict mode) | Static typing and safer development |
| Web framework | Express 5 | Routing and middleware |
| Database | PostgreSQL | Relational data storage |
| Database hosting | Neon | Managed PostgreSQL database |
| Database driver | `pg` / `pg.Pool` | Connection pooling and parameterized raw SQL |
| Password security | `bcrypt` | Hash and verify passwords |
| Authentication | `jsonwebtoken` | Sign and verify JWTs |
| Validation | Zod | Validate request data |
| Configuration | `dotenv` | Load local `.env` variables |
| Development | `tsx` | Run and watch TypeScript source files |
| Build | `tsc` | Compile TypeScript to JavaScript |
| Hosting | Vercel | Production deployment |
| API verification | Postman | Manual and automated request testing |

**No ORM is used.** Database operations are implemented with raw, parameterized SQL through the `pg` driver.

## Architecture and Project Structure

```text
eventhive-api/
├── README.md
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── sql/
│   └── schema.sql
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── validate.middleware.ts
    │   └── error.middleware.ts
    ├── modules/
    │   ├── auth/
    │   │   ├── auth.route.ts
    │   │   ├── auth.controller.ts
    │   │   ├── auth.service.ts
    │   │   ├── auth.repository.ts
    │   │   ├── auth.validation.ts
    │   │   └── auth.types.ts
    │   ├── event/
    │   │   ├── event.route.ts
    │   │   ├── event.controller.ts
    │   │   ├── event.service.ts
    │   │   ├── event.repository.ts
    │   │   ├── event.validation.ts
    │   │   └── event.types.ts
    │   └── booking/
    │       ├── booking.route.ts
    │       ├── booking.controller.ts
    │       ├── booking.service.ts
    │       ├── booking.repository.ts
    │       ├── booking.validation.ts
    │       └── booking.types.ts
    ├── scripts/
    │   └── test-db.ts
    ├── types/
    │   └── express.d.ts
    └── utils/
        └── AppError.ts
```

**File responsibilities:**

- `src/app.ts` creates/configures the Express app, mounts the API routes, registers the centralized error handler, and exports the app.
- `src/server.ts` starts the application when running locally.
- `src/config/env.ts` loads and validates required environment variables.
- `src/config/db.ts` creates a reusable PostgreSQL connection pool.
- `*.route.ts` files declare endpoints and connect middleware to controllers.
- `*.controller.ts` files process HTTP requests and format responses.
- `*.service.ts` files implement authorization decisions and business rules.
- `*.repository.ts` files execute parameterized PostgreSQL queries.
- `*.validation.ts` files define Zod schemas for incoming requests.
- `auth.middleware.ts` verifies JWTs and checks role permissions.
- `validate.middleware.ts` validates request bodies.
- `error.middleware.ts` formats known and unexpected errors.
- `AppError.ts` defines application errors with HTTP status codes.
- `sql/schema.sql` defines the tables, constraints, and timestamp triggers.

## Database Design

The database has three related tables: `users`, `events`, and `bookings`.

```mermaid
erDiagram
    users ||--o{ events : organizes
    users ||--o{ bookings : places
    events ||--o{ bookings : receives

    users {
        int id PK
        text name
        text email UK
        text password
        text role
        timestamptz created_at
        timestamptz updated_at
    }
    events {
        int id PK
        text title
        text description
        text category
        timestamptz date
        text location
        int total_seats
        int available_seats
        numeric price
        int organizer_id FK
        timestamptz created_at
        timestamptz updated_at
    }
    bookings {
        int id PK
        int event_id FK
        int attendee_id FK
        int tickets_booked
        numeric total_price
        text status
        timestamptz created_at
        timestamptz updated_at
    }
```

### `users`

Stores registered accounts. Email addresses are unique; passwords are stored as bcrypt hashes rather than plaintext. The allowed role values are `attendee` and `organizer`.

### `events`

Stores event details, ticket price, capacity, available seats, and the organizing user. The key invariant is:

```text
0 <= available_seats <= total_seats
```

The `organizer_id` column references `users.id`.

### `bookings`

Stores the associated event, booking owner, ticket quantity, purchase total, and booking status (`confirmed` or `cancelled`). The `event_id` and `attendee_id` columns reference the corresponding parent records.

Money is stored with PostgreSQL `NUMERIC(12,2)`; prices and totals may appear as strings in JSON responses (for example, `"1500.00"`).

### SQL schema initialization

The repository includes [`sql/schema.sql`](sql/schema.sql). For a **new, empty PostgreSQL database**, open the Neon SQL Editor, paste the schema, and execute it to create the tables, foreign keys, checks, and timestamp triggers.

> **Important:** `schema.sql` contains `CREATE TRIGGER` statements. Run it as an initial setup script on a fresh database; rerunning it unchanged may produce duplicate-trigger errors. Do **not** reinitialize the existing production database or delete production records.

## Getting Started Locally

### Prerequisites

- Node.js **24.x** and npm
- Git
- Access to a PostgreSQL database (Neon recommended)
- VS Code or another code editor
- Postman (optional, for API testing)

### 1. Clone the repository

```bash
git clone https://github.com/fahadalhasan73/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies

```bash
npm install
```

Or, to install exactly the dependencies locked in `package-lock.json`:

```bash
npm ci
```

### 3. Configure the environment

Copy the example file to a local `.env` file and fill in the real values:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

For Bash/macOS/Linux:

```bash
cp .env.example .env
```

If your checkout contains an example file named `env.example` (without the leading dot), rename it to `.env.example` first, or copy from that existing filename instead.

### 4. Prepare the database

Create a PostgreSQL database in Neon (or use your own PostgreSQL instance). Run [`sql/schema.sql`](sql/schema.sql) once on an empty database. Put the connection string into `DATABASE_URL` in your local `.env`.

To verify the connection:

```bash
npm run db:test
```

### 5. Start the development server

```bash
npm run dev
```

By default, the local API is available at:

```text
http://localhost:5000
```

Check its health:

```http
GET http://localhost:5000/
```

Expected response:

```json
{
  "success": true,
  "message": "EventHive API is running",
  "data": null
}
```

### 6. Build and run compiled JavaScript

```bash
npm run build
npm start
```

`npm run build` invokes `tsc` and compiles TypeScript into `dist/`. `npm start` runs `dist/server.js`.

## Environment Variables

Create `.env` locally with the following structure (use your own credentials):

```dotenv
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@YOUR_NEON_HOST/neondb?sslmode=require
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_PRIVATE_SECRET
JWT_EXPIRES_IN=7d
```

| Name | Required | Explanation |
| --- | --- | --- |
| `PORT` | No (defaults to `5000`) | Local HTTP port |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Private key for JWT signing and verification |
| `JWT_EXPIRES_IN` | Yes | JWT validity period, e.g., `7d` |

To generate a strong secret locally:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit your actual `.env`, database credentials, or signing secret to GitHub. The public `.env.example` should contain **placeholders only**. Vercel environment variables are configured separately in the Vercel project settings.

## API Authentication and Permissions

### Roles

| Action | Attendee | Organizer |
| --- | :---: | :---: |
| Register and log in | Yes | Yes |
| Browse/search events | Yes | Yes |
| Create an event | No | Yes |
| Update/delete an event owned by the user | No | Yes |
| Book tickets for another organizer's event | Yes | Yes |
| Book tickets for their own event | N/A | No |
| View own bookings | Yes | Yes |
| Cancel own eligible bookings | Yes | Yes |

Event browsing does not require authentication.

### JWT flow

1. Submit a valid email/password pair to `POST /api/v1/auth/login`.
2. EventHive verifies the password hash using bcrypt.
3. The server signs a JWT containing the user's ID and role, with an expiration time.
4. Include the returned token in subsequent protected requests.
5. The authentication middleware verifies the token and sets `req.user`.
6. Role/ownership rules then decide whether a requested operation is permitted.

Use either accepted header form:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

```http
Authorization: YOUR_JWT_TOKEN
```

**Authentication (`401`)** and **authorization (`403`)** are separate: an invalid/missing token produces `401`, while a valid token without the required permission produces `403`.

## Complete API Reference

**Production base URL:**

```text
https://eventhive-api-six.vercel.app
```

**Local base URL:**

```text
http://localhost:5000
```

All API endpoints below use JSON request/response bodies. For POST/PATCH requests with a body, send `Content-Type: application/json`.

### Endpoint Summary

| # | Method | Route | Access | Success |
| ---: | --- | --- | --- | --- |
| 1 | `POST` | `/api/v1/auth/signup` | Public | `201` |
| 2 | `POST` | `/api/v1/auth/login` | Public | `200` |
| 3 | `POST` | `/api/v1/events` | Organizer | `201` |
| 4 | `GET` | `/api/v1/events` | Public | `200` |
| 5 | `GET` | `/api/v1/events/:id` | Public | `200` |
| 6 | `PATCH` | `/api/v1/events/:id` | Event owner | `200` |
| 7 | `DELETE` | `/api/v1/events/:id` | Event owner | `200` |
| 8 | `POST` | `/api/v1/bookings` | Authenticated | `201` |
| 9 | `GET` | `/api/v1/bookings` | Authenticated | `200` |
| 10 | `PATCH` | `/api/v1/bookings/:id/cancel` | Booking owner | `200` |

### Health check — `GET /`

**Access:** Public. No request body.

```json
{
  "success": true,
  "message": "EventHive API is running",
  "data": null
}
```

### 1. Register user — `POST /api/v1/auth/signup`

**Access:** Public. `role` is optional; defaults to `attendee`. Accepted values: `attendee`, `organizer`.

**Request body:**

```json
{
  "name": "Example Organizer",
  "email": "organizer.example@example.com",
  "password": "ExamplePassword123",
  "role": "organizer"
}
```

**Successful response:** `201 Created`

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Example Organizer",
    "email": "organizer.example@example.com",
    "role": "organizer",
    "created_at": "2026-12-02T10:00:00.000Z",
    "updated_at": "2026-12-02T10:00:00.000Z"
  }
}
```

The response never returns the password hash. **Possible errors:** `400` invalid input, `409` duplicate email.

### 2. Log in — `POST /api/v1/auth/login`

**Access:** Public.

**Request body:**

```json
{
  "email": "organizer.example@example.com",
  "password": "ExamplePassword123"
}
```

**Successful response:** `200 OK`

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "SIGNED_JWT_TOKEN_HERE",
    "user": {
      "id": 1,
      "name": "Example Organizer",
      "email": "organizer.example@example.com",
      "role": "organizer"
    }
  }
}
```

**Possible errors:** `400` invalid fields, `401` incorrect credentials.

### 3. Create event — `POST /api/v1/events`

**Access:** Organizer JWT required.

**Request body:**

```json
{
  "title": "Advanced TypeScript Workshop",
  "description": "A practical workshop covering TypeScript, backend design, and modern web architecture.",
  "category": "tech",
  "date": "2027-02-15T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Successful response:** `201 Created`

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 10,
    "title": "Advanced TypeScript Workshop",
    "description": "A practical workshop covering TypeScript, backend design, and modern web architecture.",
    "category": "tech",
    "date": "2027-02-15T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-12-02T10:15:00.000Z",
    "updated_at": "2026-12-02T10:15:00.000Z"
  }
}
```

`organizer_id` comes from the verified JWT, not the request body. `available_seats` initially equals `total_seats`. **Possible errors:** `400`, `401`, `403`.

### 4. List/search events — `GET /api/v1/events`

**Access:** Public.

```http
GET /api/v1/events
GET /api/v1/events?search=typescript
```

The optional `search` query performs case-insensitive partial matching on event `title` and `description`. Events are returned newest first by creation time. A successful response uses:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

`data` contains event objects when matching events exist; an empty result is still `200 OK`.

### 5. Get event by ID — `GET /api/v1/events/:id`

**Access:** Public.

```http
GET /api/v1/events/10
```

**Successful response:** `200 OK`. Includes all event fields plus an `organizer` object:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 10,
    "title": "Advanced TypeScript Workshop",
    "description": "A practical workshop covering TypeScript, backend design, and modern web architecture.",
    "category": "tech",
    "date": "2027-02-15T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Example Organizer",
      "email": "organizer.example@example.com"
    },
    "created_at": "2026-12-02T10:15:00.000Z",
    "updated_at": "2026-12-02T10:15:00.000Z"
  }
}
```

**Possible errors:** `400` invalid ID, `404` missing event.

### 6. Update event — `PATCH /api/v1/events/:id`

**Access:** JWT for the organizer who owns this event.

```http
PATCH /api/v1/events/10
Authorization: Bearer YOUR_ORGANIZER_JWT
```

**Request body** (at least one permitted field):

```json
{
  "title": "Advanced TypeScript Masterclass",
  "total_seats": 60,
  "price": 1800.00
}
```

Permitted fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. Only supplied fields change.

**Successful response:** `200 OK` with message `"Event updated successfully"` and the updated event object in `data`.

**Seat rule:** `available_seats = new_total_seats - confirmed_tickets_sold`. Reducing capacity below the number of confirmed tickets is rejected with `400`. A price update affects future bookings only; existing booking totals remain unchanged.

**Possible errors:** `400`, `401`, `403`, `404`.

### 7. Delete event — `DELETE /api/v1/events/:id`

**Access:** JWT for the organizer who owns the event.

```http
DELETE /api/v1/events/10
Authorization: Bearer YOUR_ORGANIZER_JWT
```

**Successful response:** `200 OK`

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

An event with any **confirmed** bookings cannot be deleted (`400`). If no confirmed bookings remain, the event can be removed; its cancelled bookings are also removed through the foreign key's cascade rule.

**Possible errors:** `400`, `401`, `403`, `404`.

### 8. Book tickets — `POST /api/v1/bookings`

**Access:** Any authenticated user, provided they are not the event's organizer.

```http
POST /api/v1/bookings
Authorization: Bearer YOUR_JWT
```

**Request body:**

```json
{
  "event_id": 10,
  "tickets_booked": 2
}
```

**Successful response:** `201 Created`

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 25,
    "event_id": 10,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3600.00",
    "status": "confirmed",
    "created_at": "2026-12-02T11:00:00.000Z",
    "updated_at": "2026-12-02T11:00:00.000Z"
  }
}
```

The example assumes the updated ticket price is `1800.00`, so `2 × 1800.00 = 3600.00`. A successful booking decreases `available_seats` by `tickets_booked`.

**Possible errors:** `400` invalid quantity, insufficient seats, or event already started; `401` unauthorized; `403` own event; `404` missing event.

### 9. View my bookings — `GET /api/v1/bookings`

**Access:** JWT required. Returns only the authenticated user's bookings, newest first.

```http
GET /api/v1/bookings
Authorization: Bearer YOUR_JWT
```

**Successful response:** `200 OK`

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 25,
      "event": {
        "id": 10,
        "title": "Advanced TypeScript Masterclass",
        "date": "2027-02-15T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3600.00",
      "status": "confirmed",
      "created_at": "2026-12-02T11:00:00.000Z"
    }
  ]
}
```

The `data` array can be empty for users with no bookings. **Possible error:** `401`.

### 10. Cancel booking — `PATCH /api/v1/bookings/:id/cancel`

**Access:** JWT required; only the user who owns the booking can cancel it.

```http
PATCH /api/v1/bookings/25/cancel
Authorization: Bearer YOUR_JWT
```

No request body is required.

**Successful response:** `200 OK`

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 25,
    "event_id": 10,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3600.00",
    "status": "cancelled",
    "created_at": "2026-12-02T11:00:00.000Z",
    "updated_at": "2026-12-02T11:30:00.000Z"
  }
}
```

Cancellation changes the status to `cancelled` and restores the booked seats. Cancellation is disallowed after the event has started (`400`), and cancelling the same booking again returns `409`.

**Possible errors:** `400`, `401`, `403`, `404`, `409`.

> **Example-data note:** Sample users, IDs, times, and records above are illustrations only. Your actual database-generated IDs and timestamps will differ.

## Business Rules and Data Integrity

### Inventory consistency

Booking and cancellation update both the `events` and `bookings` tables inside database transactions. The repository uses PostgreSQL row-level locks (`SELECT ... FOR UPDATE`) to serialize changes to a particular event's remaining seats.

**Booking transaction:**

```text
BEGIN
  -> Lock event row
  -> Verify existence, ownership, date, and capacity
  -> Decrease available_seats
  -> Insert confirmed booking with calculated total_price
COMMIT
```

If a step fails, the transaction rolls back and the connection is released to the pool.

**Cancellation transaction:**

```text
BEGIN
  -> Identify related event and lock its row
  -> Lock and recheck booking
  -> Verify booking ownership, status, and event date
  -> Set status = cancelled
  -> Restore booked seats to the event
COMMIT
```

Event capacity updates and deletion also use transactions and locks. The implementation consistently locks the parent event before its bookings to reduce deadlock risks.

### Examples

- **Creating an event:** `total_seats = 50` → `available_seats = 50`.
- **Booking 3 tickets:** `available_seats = 47`.
- **Cancelling that booking:** `available_seats = 50`.
- **Resizing to 60 with 10 sold:** `available_seats = 50`.
- **Resizing to 5 with 10 sold:** rejected (`400`).
- **Changing event price:** does not retroactively change the `total_price` stored on existing bookings.

## Error Handling

The API uses a centralized Express error-handling middleware and a custom `AppError` class. Expected application errors return the corresponding HTTP status; unexpected errors are handled without exposing internal stack traces or database credentials.

**Standard success response:**

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

**Validation error example:**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

Actual validation messages depend on the input and Zod schema.

| Status | Meaning | Example |
| --- | --- | --- |
| `200` | Successful read, update, cancellation, or deletion | Fetch events |
| `201` | Resource created | Signup, create event, booking |
| `400` | Invalid request or business-rule violation | Insufficient seats |
| `401` | Missing, invalid, or expired JWT | Protected request without a token |
| `403` | Insufficient role or ownership permissions | Attendee attempts to create event |
| `404` | Resource not found | Unknown event ID |
| `409` | Duplicate or conflicting operation | Duplicate signup, cancel twice |
| `500` | Unexpected server-side failure | Unhandled database/server error |

## Production Deployment

**Live API:** https://eventhive-api-six.vercel.app/

The Express backend is deployed on **Vercel** from the GitHub `main` branch. The application uses a separate **Neon PostgreSQL** database, which is reached over the database connection string stored in Vercel's environment settings.

### Deploy your own copy to Vercel

1. Push the project to a GitHub repository.
2. Open the Vercel dashboard and select **Add New → Project**.
3. Import the GitHub repository.
4. Set the project root directory to `./` and select the **Express** application preset.
5. Keep the default build/output settings unless a deployment error explicitly requires a change.
6. Add `DATABASE_URL`, `JWT_SECRET`, and `JWT_EXPIRES_IN` in **Project → Settings → Environment Variables**.
7. Deploy the application, then visit its assigned URL.
8. Test `GET /`, `GET /api/v1/events`, and `POST /api/v1/auth/login` to verify the server, database, and authentication.

**Important:** `.env` remains local and is not uploaded to GitHub. Vercel injects the production environment variables into its runtime independently. Changing production environment variables may require a new deployment to take effect.

## Testing and Verification

### Postman production integration tests

The deployed API was tested against:

```text
https://eventhive-api-six.vercel.app
```

**Reported Collection Runner results — December 2, 2026:**

| Metric | Result |
| --- | ---: |
| Requests executed | 63 |
| Assertions passed | **285** |
| Assertions failed | **0** |
| Skipped | 0 |
| Errors | 0 |
| Pass rate for executed assertions | **100%** |

These results were obtained from a **sequential Postman production test run**. They cover authentication, RBAC, event CRUD, booking inventory, cancellation, validation, expected error codes, and cleanup scenarios.

### Testing categories

1. **Public API:** health check and event listing.
2. **Authentication:** organizer/attendee signup, login, duplicate email, invalid credentials.
3. **Events:** create, list, search, get single event, update, delete, invalid inputs, ownership rules.
4. **Bookings:** ticket totals, inventory deduction, insufficient seats, self-booking restrictions.
5. **Cancellations:** ownership, status conflicts, seat restoration, booking history.
6. **Cleanup and edge cases:** delete restrictions, past-event bookings, missing resources.

### Manual verification with Postman

Create an environment variable:

```text
baseUrl = https://eventhive-api-six.vercel.app
```

Then test these requests in sequence:

```text
GET    {{baseUrl}}/
GET    {{baseUrl}}/api/v1/events
POST   {{baseUrl}}/api/v1/auth/signup
POST   {{baseUrl}}/api/v1/auth/login
POST   {{baseUrl}}/api/v1/events
GET    {{baseUrl}}/api/v1/events/:id
PATCH  {{baseUrl}}/api/v1/events/:id
POST   {{baseUrl}}/api/v1/bookings
GET    {{baseUrl}}/api/v1/bookings
PATCH  {{baseUrl}}/api/v1/bookings/:id/cancel
DELETE {{baseUrl}}/api/v1/events/:id
```

Use a valid organizer JWT to create an event; use a different authenticated user to book its tickets; then cancel before deleting the event.

> **Testing limitation:** These 63 requests were sequential. The results do not constitute a dedicated simultaneous-booking stress test or a high-load benchmark. The code uses transactions and row locks, but concurrency/load testing should be evaluated separately for production scaling.

> **Database caution:** Integration tests write real rows to Neon. Temporary users may remain even when test events and bookings are cleaned up.

## Technical Interview

The assignment requires an interview video answering **any two prescribed theory questions**, each in approximately 2–4 minutes.

The selected topics for this project are:

1. **JWT Authentication Flow:** How EventHive issues a signed JWT after login and verifies it in Express middleware to authenticate later requests without maintaining server-side login sessions.
2. **Role-Based Authorization (RBAC):** How `authMiddleware`, `authorizeRoles("organizer")`, and service-level event ownership checks restrict protected operations.

**Video URL:** **TODO — Paste your public interview video link here.**

> The link should be publicly viewable (e.g., Google Drive with "Anyone with the link" access or an unlisted YouTube video), following the assignment instructions.

## Useful Commands

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies |
| `npm ci` | Clean installation using the lockfile |
| `npm run dev` | Start the development server with file watching |
| `npm run db:test` | Test PostgreSQL connectivity |
| `npm run build` | Compile TypeScript with `tsc` |
| `npm start` | Run the compiled application |
| `git status` | Inspect working-tree changes |
| `git add README.md` | Stage documentation updates |
| `git commit -m "docs: add complete EventHive API documentation"` | Commit README changes |
| `git push origin main` | Push changes to GitHub and trigger connected Vercel deployment |

---

**EventHive — Event & Ticket Booking Backend**  
Source: https://github.com/fahadalhasan73/eventhive-api  
Live API: https://eventhive-api-six.vercel.app/
