import { Request, Response } from "express";
import { eventsService } from "./events.service";

const createEvents = async (req: Request, res: Response) => {
    try {

        const eventPayload = {
            organizer_id: req.user?.id,
            ...req.body,

        }
        const result = await eventsService.createEventIntoDb(eventPayload);

        res.status(201).json({ success: true, message: "Event created successfully", data: result })



    } catch (error) {

        res.status(400).json({ success: true, message: "Missing required fields" });

    }

}

export const eventsController = {

    createEvents
}