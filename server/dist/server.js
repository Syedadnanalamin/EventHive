
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import { compare, genSalt, hash } from "bcrypt-ts";

// src/db/index.ts
import { Pool } from "pg";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  database: process.env.DATABASE_URL,
  jwt_sicret: process.env.JWT_SICRET
};
var config_default = config;

// src/db/index.ts
var pool = new Pool({
  connectionString: config_default.database
});
var initDb = async () => {
  try {
    const res = await pool.query(`

       CREATE TABLE IF NOT EXISTS users  (
       id SERIAL PRIMARY KEY,
       name VARCHAR(100) NOT NULL,
       email VARCHAR(255) UNIQUE NOT NULL,
       password VARCHAR(255) NOT NULL,
       role VARCHAR(20) NOT NULL DEFAULT 'attendee'
       CHECK (role IN ('attendee', 'organizer')),
       created_at TIMESTAMPTZ DEFAULT NOW(),
       updated_at TIMESTAMPTZ DEFAULT NOW()
                 );
         CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    date TIMESTAMPTZ NOT NULL,
    location VARCHAR(255) NOT NULL,
    total_seats INTEGER NOT NULL CHECK (total_seats > 0),
    available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    organizer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
          );

        CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    attendee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
    total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
      );
            
            
            
            
            
            `);
    console.log("database successfully connected");
  } catch (error) {
    console.log("database connection failed", error);
  }
};

// src/modules/auth/auth.service.ts
import jwt from "jsonwebtoken";
var createUserIntoDb = async (payload) => {
  const { name, email, password, role } = payload;
  const salt = await genSalt(10);
  const hashPassword = await hash(password, salt);
  const result = await pool.query(
    `
  INSERT INTO users (name,email,password,role) VALUES
  ($1,$2,$3,COALESCE($4,'attendee')) RETURNING * 
    `,
    [name, email, hashPassword, role]
  );
  delete result.rows[0].password;
  return result.rows[0];
};
var logIntoDb = async (payload) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1    
        `,
    [email]
  );
  if (user.rowCount == 0) {
    throw new Error("Invalid email or password");
  }
  const matchPassword = await compare(password, user.rows[0].password);
  if (!matchPassword) {
    throw new Error("Invalid email or password");
  }
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const accessToken = jwt.sign(jwtPayload, config_default.jwt_sicret, {
    expiresIn: "7d"
  });
  return {
    accessToken,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role
    }
  };
};
var authService = {
  createUserIntoDb,
  logIntoDb
};

// src/modules/auth/auth.controller.ts
var signup = async (req, res) => {
  try {
    const result = await authService.createUserIntoDb(req.body);
    res.status(201).json({ success: true, message: "User registered successfully", data: result });
  } catch (error) {
    if (error.code === "23505") {
      res.status(409).json({ success: false, message: "Email already registered", data: error });
    } else {
      res.status(400).json({ success: false, message: "Email already registered", data: error });
    }
  }
};
var login = async (req, res) => {
  try {
    const result = await authService.logIntoDb(req.body);
    res.status(200).json({ success: true, message: "login successfull", data: result });
  } catch (error) {
    if (error.message === "Invalid email or password") {
      res.status(401).json({ success: false, message: error?.message, error });
    } else {
      res.status(400).json({ success: false, message: "Validation failed", error });
    }
  }
};
var authController = {
  signup,
  login
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signup);
router.post("/login", authController.login);
var authRoute = router;

// src/modules/events/events.route.ts
import { Router as Router2 } from "express";

// src/modules/events/events.service.ts
var createEventIntoDb = async (params) => {
  const query = `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *;
  `;
  const values = [
    params.title,
    params.description,
    params.category,
    params.date,
    params.location,
    params.total_seats,
    params.price,
    params.organizer_id
  ];
  const { rows } = await pool.query(query, values);
  return rows[0];
};
var getAllEventsFromDb = async () => {
  const query = `
        SELECT * FROM events
        ORDER BY created_at DESC;
    `;
  const { rows } = await pool.query(query);
  return rows;
};
var getSingleEventFromDb = async (id) => {
  const query = `
        SELECT * FROM events
        WHERE id = $1;
    `;
  const result = await pool.query(query, [id]);
  if (result.rowCount === 0) {
    throw new Error("Invalid event id!");
  }
  return result.rows[0];
};
var updateEventFromDb = async (payload, event_id, organizer_id) => {
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  const fields = Object.keys(payload).filter(
    (key) => allowedFields.includes(key)
  );
  if (fields.length === 0) {
    throw new Error("At least one valid field is required!");
  }
  const setQuery = fields.map((field, index) => `${field} = $${index + 1}`).join(", ");
  const values = fields.map((field) => payload[field]);
  values.push(event_id);
  values.push(organizer_id);
  const query = `
        UPDATE events
        SET ${setQuery}
        WHERE id = $${values.length - 1}
        AND organizer_id = $${values.length}
        RETURNING *;
    `;
  const { rows } = await pool.query(query, values);
  if (rows.length === 0) {
    throw new Error("Event not found or you are not authorized!");
  }
  return rows[0];
};
var deleteEventFromDb = async (event_id, organizer_id) => {
  const query = `
        DELETE FROM events
        WHERE id = $1
        AND organizer_id = $2
        RETURNING *;
    `;
  const { rows } = await pool.query(query, [
    event_id,
    organizer_id
  ]);
  if (rows.length === 0) {
    throw new Error("Event not found or you are not authorized!");
  }
  return rows[0];
};
var eventsService = {
  createEventIntoDb,
  getAllEventsFromDb,
  getSingleEventFromDb,
  updateEventFromDb,
  deleteEventFromDb
};

// src/modules/events/events.controller.ts
var createEvents = async (req, res) => {
  try {
    const eventPayload = {
      organizer_id: req.user?.id,
      ...req.body
    };
    const result = await eventsService.createEventIntoDb(eventPayload);
    res.status(201).json({ success: true, message: "Event created successfully", data: result });
  } catch (error) {
    res.status(400).json({ success: true, message: "Missing required fields" });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const result = await eventsService.getAllEventsFromDb();
    res.status(200).json({ success: true, message: "Events retrieved successfully", data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message, error });
  }
};
var getSingleEvent = async (req, res) => {
  try {
    const result = await eventsService.getSingleEventFromDb(Number(req.params.id));
    res.status(200).json({ success: true, message: "Event retrieved successfully", data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message, error });
  }
};
var updateSingleEvent = async (req, res) => {
  try {
    const payload = req.body;
    const organizer_id = req.user?.id;
    const event_id = Number(req.params.id);
    const result = await eventsService.updateEventFromDb(payload, event_id, organizer_id);
    res.status(200).json({ success: true, message: "Event updated successfully", data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message, error });
  }
};
var deleteSingleEvent = async (req, res) => {
  try {
    const organizer_id = req.user?.id;
    const event_id = Number(req.params.id);
    const result = await eventsService.deleteEventFromDb(event_id, organizer_id);
    res.status(200).json({ success: true, message: "Event deleted successfully", data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message, error });
  }
};
var eventsController = {
  createEvents,
  getAllEvents,
  getSingleEvent,
  updateSingleEvent,
  deleteSingleEvent
};

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";
var auth = (...roles) => {
  return async (req, res, next) => {
    const accessToken = req.headers.authorization;
    if (!accessToken) {
      return res.status(401).json({ success: false, message: "Unauthorized access" });
    }
    const decode = jwt2.verify(accessToken, config_default.jwt_sicret);
    const user = await pool.query(
      `
    SELECT * FROM users WHERE id=$1
    `,
      [decode.id]
    );
    if (user.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found!!"
      });
    }
    const authorizedUser = roles.includes(decode.role);
    if (!authorizedUser) {
      return res.status(403).json({
        success: false,
        message: " insufficient role permissions"
      });
    }
    req.user = {
      id: decode.id,
      role: decode.role
    };
    return next();
  };
};

// src/modules/events/events.route.ts
var router2 = Router2();
router2.post("/", auth("organizer"), eventsController.createEvents);
router2.get("/", eventsController.getAllEvents);
router2.get("/:id", eventsController.getSingleEvent);
router2.patch("/:id", auth("organizer"), eventsController.updateSingleEvent);
router2.delete("/:id", auth("organizer"), eventsController.deleteSingleEvent);
var eventsRoute = router2;

// src/modules/bookings/bookings.route.ts
import { Router as Router3 } from "express";

// src/utils/AppError.ts
var AppError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
  statusCode;
};

// src/modules/bookings/booking.service.ts
var bookEventIntoDb = async (payload) => {
  const eventQuery = `
        SELECT * FROM events
        WHERE id = $1;
    `;
  const { rows } = await pool.query(eventQuery, [
    payload.event_id
  ]);
  if (rows.length === 0) {
    throw new AppError(404, "Event not found!");
  }
  const event = rows[0];
  if (Number(event.organizer_id) === Number(payload.attendee_id)) {
    throw new AppError(403, "You cannot book your own event!");
  }
  if (new Date(event.date).getTime() < Date.now()) {
    throw new AppError(400, "Event has already passed!");
  }
  if (payload.tickets_booked <= 0) {
    throw new AppError(400, "Invalid ticket quantity!");
  }
  if (event.available_seats < payload.tickets_booked) {
    throw new AppError(400, "Insufficient available seats!");
  }
  const total_price = Number(event.price) * payload.tickets_booked;
  const updateQuery = `
        UPDATE events
        SET available_seats = available_seats - $1
        WHERE id = $2;
    `;
  await pool.query(updateQuery, [
    payload.tickets_booked,
    payload.event_id
  ]);
  const bookingQuery = `
        INSERT INTO bookings (
            event_id,
            attendee_id,
            tickets_booked,
            total_price,
            status
        )
        VALUES ($1, $2, $3, $4, 'confirmed')
        RETURNING *;
    `;
  const bookingValues = [
    payload.event_id,
    payload.attendee_id,
    payload.tickets_booked,
    total_price
  ];
  const { rows: bookingRows } = await pool.query(
    bookingQuery,
    bookingValues
  );
  return bookingRows[0];
};
var getMyBookedEventDb = async (attendee_id) => {
  const query = `
        SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings AS b
        JOIN events AS e
        ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC;
    `;
  const { rows } = await pool.query(query, [attendee_id]);
  return rows;
};
var cancelBookingFromDb = async (payload) => {
  const { userId, bookingId } = payload;
  const query = `
        UPDATE bookings
        SET status = 'cancelled'
        WHERE id = $1
        AND attendee_id = $2
        AND status = 'confirmed'
        RETURNING *;
    `;
  const { rows } = await pool.query(query, [
    bookingId,
    userId
  ]);
  if (rows.length === 0) {
    throw new AppError(
      404,
      "Booking not found or you are not authorized to cancel!"
    );
  }
  return rows[0];
};
var bookingService = {
  bookEventIntoDb,
  getMyBookedEventDb,
  cancelBookingFromDb
};

// src/modules/bookings/bookings.controller.ts
var bookEvent = async (req, res) => {
  try {
    const { event_id, tickets_booked } = req.body;
    console.log(event_id);
    const payload = {
      event_id,
      tickets_booked,
      attendee_id: req.user?.id
    };
    const result = await bookingService.bookEventIntoDb(payload);
    res.status(201).json({ success: true, message: "Tickets booked successfully", data: result });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }
    res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var getAllBookedEvents = async (req, res) => {
  try {
    const result = await bookingService.getMyBookedEventDb(Number(req.user?.id));
    res.status(200).json({ success: true, message: "Bookings retrieved successfully", data: result });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error
    });
  }
};
var cancelBooking = async (req, res) => {
  try {
    const payload = {
      userId: req.user?.id,
      bookingId: Number(req.params.id)
    };
    const result = await bookingService.cancelBookingFromDb(payload);
    res.status(200).json({ success: true, message: "Booking cancelled successfully", data: result });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ success: false, message: error.message, error });
    }
  }
};
var bookingController = {
  bookEvent,
  getAllBookedEvents,
  cancelBooking
};

// src/modules/bookings/bookings.route.ts
var router3 = Router3();
router3.post("/", auth("organizer", "attendee"), bookingController.bookEvent);
router3.get("/", auth("organizer", "attendee"), bookingController.getAllBookedEvents);
router3.patch("/:id/cancel", auth("organizer", "attendee"), bookingController.cancelBooking);
var bookingsRoute = router3;

// src/app.ts
var app = express();
app.use(express.json());
app.use(cors());
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventsRoute);
app.use("/api/v1/bookings", bookingsRoute);
app.get("/", (req, res) => {
  res.json({ message: "this is the route page" });
});
var app_default = app;

// src/server.ts
async function main() {
  await initDb();
  app_default.listen(config_default.port, () => {
    console.log("server is listeing to", config_default.port);
  });
}
main();
//# sourceMappingURL=server.js.map