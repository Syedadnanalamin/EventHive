import { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../utils/AppError";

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
}

const getAllBookedEvents = async (req: Request, res: Response) => {

    try {
        const result = await bookingService.getMyBookedEventDb(Number(req.user?.id));
        res.status(200).json({ success: true, message: "Bookings retrieved successfully", data: result });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error
        });
    }

}


const cancelBooking = async (req: Request, res: Response) => {

    try {

        const payload = {
            userId: req.user?.id as number,
            bookingId: Number(req.params.id)

        }
        const result = await bookingService.cancelBookingFromDb(payload);
        res.status(200).json({ success: true, message: "Booking cancelled successfully", data: result });

    } catch (error) {

        if (error instanceof AppError) {

            res.status(error.statusCode).json({ success: false, message: error.message, error: error });
        }

    }


}
export const bookingController = {

    bookEvent,
    getAllBookedEvents,
    cancelBooking
}