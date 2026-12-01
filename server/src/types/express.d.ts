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
