# 🎉 EventHive – Event & Ticket Booking Platform API

A scalable, modular backend platform for managing community events, ticket reservations with real-time seat-count inventory, and role-based event organization. Built with **Node.js**, **Express 5**, **TypeScript**, and **PostgreSQL** using native parameterized SQL queries (`pg`).

## 🔗 Project Links

* **GitHub Repository:** <https://github.com/Syedadnanalamin/EventHive>
* **Live Deployment:** <https://event-hive-ten-peach.vercel.app>
* **Technical Interview Video:** [Watch on Google Drive](https://drive.google.com/file/d/14KYaaEXA_IaB_L4bjff4LfSB4-LncDNl/view?usp=sharing)

---

## 🛠️ Technology Stack & Architecture

* **Runtime:** Node.js (LTS 22.x or 24.x)
* **Language:** TypeScript (`strict: true`, including `noImplicitAny`)
* **Framework:** Express.js v5.x using feature-based modular & layered architecture (`route` → `controller` → `service` → optional `repository`)
* **Database:** PostgreSQL using native `pg` (`Pool`) connection pooling — **No ORMs**
* **Query Safety:** Parameterized raw SQL queries (`pool.query($1, ...)`) mandatory for every database operation; user input is never concatenated into SQL strings
* **Security & Auth:** `bcrypt` (8–12 salt rounds) for password hashing and `jsonwebtoken` for stateless JWT authentication
* **Validation & Error Handling:** Request/query/path validation middleware and centralized error-handling middleware using a custom `AppError` class

---

## 👥 User Roles & Permissions

* **`attendee`:**
  * Register (`POST /api/v1/auth/signup`) and log in (`POST /api/v1/auth/login`)
  * Search and view events (`GET /api/v1/events?search=...`, `GET /api/v1/events/:id`)
  * Book tickets for events with automatic available seat validation and price calculation (`POST /api/v1/bookings`)
  * View own booking history (`GET /api/v1/bookings`) and cancel own bookings (`PATCH /api/v1/bookings/:id/cancel`)
* **`organizer`:**
  * Inherits all `attendee` capabilities, except booking tickets for their own events (rejected with `403`)
  * Create (`POST /api/v1/events`), update (`PATCH /api/v1/events/:id`), and delete (`DELETE /api/v1/events/:id`) their own organized events

---

## 📂 Folder Structure

```text
├── README.md
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── utils/
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

---

## ⚙️ Environment Variables (`.env.example`)

Create a `.env` file in the project root with the following variables:

```env
PORT=5000
DATABASE_URL=postgresql://<username>:<password>@<host>/<dbname>?sslmode=require
JWT_SECRET=your_strong_jwt_secret_key
JWT_EXPIRES_IN=7d
```

---

## 🗄️ Database Schema (PostgreSQL)

Run the following SQL statements to create the `users`, `events`, and `bookings` tables with constraints and timestamps:

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  location VARCHAR(255) NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  organizer_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INTEGER NOT NULL REFERENCES users(id),
  tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 🚀 Local Setup & Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Syedadnanalamin/EventHive.git
   cd EventHive
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your PostgreSQL `DATABASE_URL` and `JWT_SECRET`.
4. **Run database migrations / schema SQL:**
   Execute the schema SQL above against your PostgreSQL database.
5. **Start the development or production server:**
   ```bash
   npm run dev
   ```
   Or build and run compiled TypeScript:
   ```bash
   npm run build
   npm start
   ```

---

## 🔐 Authentication & Headers

* **JWT Payload:** `{ "id": <user id>, "role": "<role>" }`
* **Authorization Header:** Protected endpoints accept both `Authorization: Bearer <JWT_TOKEN>` and `Authorization: <JWT_TOKEN>`.
* **Resource Lookup Order:** For `:id` routes, check that the resource exists first (`404`), then check ownership/permission (`403`).

---

## 🌐 API Endpoints Specification

Base URL (Production): `https://event-hive-ten-peach.vercel.app`

### 1. User Registration
* **Endpoint:** `POST /api/v1/auth/signup`
* **Access:** Public
* **Request Body:**
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
* **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-11-15T09:00:00.000Z",
      "updated_at": "2026-11-15T09:00:00.000Z"
    }
  }
  ```
* **Error Cases:** `400` validation failure · `409` email already registered

### 2. User Login
* **Endpoint:** `POST /api/v1/auth/login`
* **Access:** Public
* **Request Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```
* **Error Cases:** `400` validation failure · `401` invalid email or password

### 3. Create Event
* **Endpoint:** `POST /api/v1/events`
* **Access:** Protected (`organizer` role only)
* **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
* **Request Body:**
  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```
* **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
* **Error Cases:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

### 4. Search Events (`GET /api/v1/events`)
* **Endpoint:** `GET /api/v1/events?search=TypeScript`
* **Access:** Public
* **Implementation Note:** Event retrieval in this implementation is driven by search (`search` query parameter performing case-insensitive `ILIKE` matching on `title` or `description`) rather than an unfiltered `getAll` listing.
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
      {
        "id": 1,
        "title": "TypeScript Advanced Architecture",
        "description": "Deep dive into enterprise TS patterns and modular design.",
        "category": "tech",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub",
        "total_seats": 50,
        "available_seats": 50,
        "price": "1500.00",
        "organizer_id": 1,
        "created_at": "2026-11-15T10:30:00.000Z",
        "updated_at": "2026-11-15T10:30:00.000Z"
      }
    ]
  }
  ```

### 5. Get Single Event by ID
* **Endpoint:** `GET /api/v1/events/:id`
* **Access:** Public
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "organizer": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com"
      },
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
* **Error Cases:** `400` invalid id · `404` event not found

### 6. Update Event
* **Endpoint:** `PATCH /api/v1/events/:id`
* **Access:** Protected (`organizer` role who created the event)
* **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
* **Request Body:**
  ```json
  {
    "title": "TypeScript Masterclass",
    "total_seats": 60
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Masterclass",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 60,
      "available_seats": 60,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T11:00:00.000Z"
    }
  }
  ```
* **Error Cases:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete Event
* **Endpoint:** `DELETE /api/v1/events/:id`
* **Access:** Protected (`organizer` role who created the event)
* **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```
* **Error Cases:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book Event Tickets
* **Endpoint:** `POST /api/v1/bookings`
* **Access:** Protected (`attendee` or `organizer`)
* **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
* **Request Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
* **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T11:15:00.000Z"
    }
  }
  ```
* **Error Cases:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. Get User Bookings
* **Endpoint:** `GET /api/v1/bookings`
* **Access:** Protected (any authenticated user; returns only bookings of `req.user.id`, newest first)
* **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "event": {
          "id": 1,
          "title": "TypeScript Masterclass",
          "date": "2026-12-10T10:00:00.000Z",
          "location": "Dhaka Tech Hub"
        },
        "tickets_booked": 2,
        "total_price": "3000.00",
        "status": "confirmed",
        "created_at": "2026-11-15T11:15:00.000Z"
      }
    ]
  }
  ```
* **Error Cases:** `401` missing/invalid token

### 10. Cancel Booking
* **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
* **Access:** Protected (any authenticated user who owns the booking)
* **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Booking cancelled successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "cancelled",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T12:00:00.000Z"
    }
  }
  ```
* **Error Cases:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled