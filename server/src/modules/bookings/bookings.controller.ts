import { Request, Response } from "express";
import { bookingService } from "./booking.service";

const bookEvent = async (req: Request, res: Response) => {



    try {

        const { event_id, tickets_booked } = req.body;
        console.log(event_id)
        const payload = {
            event_id,
            tickets_booked,
            attendee_id: req.user?.id as number
        }

        const result = await bookingService.bookEventIntoDb(payload);
        res.status(201).json({ success: true, message: "Tickets booked successfully", data: result })

    } catch (error: any) {

        res.status(500).json({ success: false, message: "Internal server error!", error: error });

    }
}


export const bookingController = {

    bookEvent
}