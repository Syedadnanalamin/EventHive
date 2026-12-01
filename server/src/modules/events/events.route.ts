import { Router } from "express";
import { eventsController } from "./events.controller";
import { auth } from "../../middleware/auth";

const router = Router();
router.post("/create", auth("organizer"), eventsController.createEvents);

export const eventsRoute = router; 