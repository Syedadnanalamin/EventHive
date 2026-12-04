import { Request, Response } from "express";
import { eventsService } from "./events.service";
import { AppError } from "../../utils/AppError";

const createEvents = async (req: Request, res: Response) => {
    try {

        const eventPayload = {
            organizer_id: req.user?.id,
            ...req.body,

        }
        const result = await eventsService.createEventIntoDb(eventPayload);

        res.status(201).json({ success: true, message: "Event created successfully", data: result })



    } catch (error) {

        if (error instanceof AppError) {

            res.status(error.statusCode).json({ success: false, message: error.message, error: error });
        }

        else {


            res.status(400).json({ success: false, message: "Invalid user input format" })
        }

    }

}

const getAllEvents = async (req: Request, res: Response) => {
    try {

        const result = await eventsService.getAllEventsFromDb();

        res.status(200).json({ success: true, message: "Events retrieved successfully", data: result })

    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message, error: error });
    }



}


const getSingleEvent = async (req: Request, res: Response) => {

    try {

        const result = await eventsService.getSingleEventFromDb(Number(req.params.id));
        res.status(200).json({ success: true, message: "Event retrieved successfully", data: result })


    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message, error: error })


    }

}

const updateSingleEvent = async (req: Request, res: Response) => {


    try {

        const payload = req.body;
        const organizer_id = req.user?.id as number;

        const event_id = Number(req.params.id);
        const result = await eventsService.updateEventFromDb(payload, event_id, organizer_id);

        res.status(200).json({ success: true, message: "Event updated successfully", data: result })

    } catch (error: any) {

        res.status(400).json({ success: false, message: error.message, error: error });
    }

}
const deleteSingleEvent = async (req: Request, res: Response) => {


    try {

        const organizer_id = req.user?.id as number;
        const event_id = Number(req.params.id);
        const result = await eventsService.deleteEventFromDb(event_id, organizer_id);

        res.status(200).json({ success: true, message: "Event deleted successfully", data: result })

    } catch (error: any) {

        res.status(400).json({ success: false, message: error.message, error: error });
    }

}

export const eventsController = {

    createEvents,
    getAllEvents,
    getSingleEvent,
    updateSingleEvent,
    deleteSingleEvent
}