import { Router } from "express";
import { eventsController } from "./events.controller";
import { auth } from "../../middleware/auth";

const router = Router();
router.post("/", auth("organizer"), eventsController.createEvents);
router.get("/", eventsController.getAllEvents);
router.get("/:id", eventsController.getSingleEvent);
router.patch("/:id", auth("organizer"), eventsController.updateSingleEvent);
router.delete("/:id", auth("organizer"), eventsController.deleteSingleEvent);

export const eventsRoute = router; 