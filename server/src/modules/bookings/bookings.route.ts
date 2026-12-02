import { Router } from "express";
import { bookingController } from "./bookings.controller";
import { auth } from "../../middleware/auth";
const router = Router();

router.post("/", auth("organizer", "attendee"), bookingController.bookEvent);
router.get("/", auth("organizer", "attendee"), bookingController.getAllBookedEvents);
router.patch("/:id/cancel", auth("organizer", "attendee"), bookingController.cancelBooking);


export const bookingsRoute = router;