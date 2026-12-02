import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import { authRoute } from './modules/auth/auth.route';
import { eventsRoute } from './modules/events/events.route';
import { bookingsRoute } from './modules/bookings/bookings.route';
const app: Express = express();

// parse json data to js obj formate which come from client to req.body
app.use(express.json());
app.use(cors())


app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventsRoute);
app.use("/api/v1/bookings", bookingsRoute);


app.get('/', (req: Request, res: Response) => {
    res.json({ message: "this is the route page" });
});

export default app; 