import 'express';
export interface UserPayload {
    id: number;
    role: 'attendee' | 'organizer';
}

declare global {
    namespace Express {
        interface Request {
            user?: UserPayload;
        }
    }
}


export interface bookEvent {

    event_id: number,
    tickets_booked: number,
    attendee_id: number
}
