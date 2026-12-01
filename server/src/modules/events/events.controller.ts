import { Request, Response } from "express";
import { eventsService, getSingleEventFromDb } from "./events.service";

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

const getAllEvents = async (req: Request, res: Response) => {
    try {

        const result = await eventsService.getAllEventsFromDb();

        res.status(200).json({ success: true, message: "Events retrieved successfully", data: result })

    } catch (error) {

    }



}


const getSingleEvent = async (req: Request, res: Response) => {

    try {

        const result = await getSingleEventFromDb(Number(req.params.id));
        res.status(200).json({ success: true, message: "Event retrieved successfully", data: result })


    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message, error: error })


    }

}

export const eventsController = {

    createEvents,
    getAllEvents,
    getSingleEvent
}