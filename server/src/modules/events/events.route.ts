import { Router } from "express";
import { eventsController } from "./events.controller";
import { auth } from "../../middleware/auth";
import { validRequest } from "../../middleware/validateRequest";
import { createEventSchema } from "./events.validation";

const router = Router();
router.post("/", auth("organizer"), validRequest(createEventSchema), eventsController.createEvents);
router.get("/", eventsController.getAllEvents);
router.get("/:id", eventsController.getSingleEvent);
router.patch("/:id", auth("organizer"), eventsController.updateSingleEvent);
router.delete("/:id", auth("organizer"), eventsController.deleteSingleEvent);

export const eventsRoute = router; 