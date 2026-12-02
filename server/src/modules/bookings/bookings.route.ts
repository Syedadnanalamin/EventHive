import { Router } from "express";
import { bookingController } from "./bookings.controller";
import { auth } from "../../middleware/auth";
const router = Router();

router.post("/", auth("organizer", "attendee"), bookingController.bookEvent);


export const bookingsRoute = router;