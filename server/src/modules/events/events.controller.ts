import { Request, Response } from "express";

const createEvents = (req: Request, res: Response) => {
    try {

        res.status(200).json({ success: true, message: "this is the event page" })

        console.log("this is the user ", req.user)

    } catch (error) {

    }

}

export const eventsController = {

    createEvents
}