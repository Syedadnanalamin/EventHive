import { pool } from "../../db";
import { bookEvent } from "../../types/express";
import { cancelBooking } from "../../types/typse";
import { AppError } from "../../utils/AppError";

const bookEventIntoDb = async (payload: bookEvent) => {

    // 1. Find event
    const eventQuery = `
        SELECT * FROM events
        WHERE id = $1;
    `;

    const { rows } = await pool.query(eventQuery, [
        payload.event_id
    ]);

    if (rows.length === 0) {
        throw new AppError(404, "Event not found!");
    }

    const event = rows[0];

    // 2. Check organizer
    if (Number(event.organizer_id) === Number(payload.attendee_id)) {
        throw new AppError(403, "You cannot book your own event!");
    }

    // 3. Check event date
    if (new Date(event.date).getTime() < Date.now()) {
        throw new AppError(400, "Event has already passed!");
    }

    // 4. Check tickets
    if (payload.tickets_booked <= 0) {
        throw new AppError(400, "Invalid ticket quantity!");
    }

    // 5. Check available seats
    if (event.available_seats < payload.tickets_booked) {
        throw new AppError(400, "Insufficient available seats!");
    }

    // 6. Calculate total price
    const total_price =
        Number(event.price) * payload.tickets_booked;

    // 7. Update available seats
    const updateQuery = `
        UPDATE events
        SET available_seats = available_seats - $1
        WHERE id = $2;
    `;

    await pool.query(updateQuery, [
        payload.tickets_booked,
        payload.event_id
    ]);

    // 8. Insert booking
    const bookingQuery = `
        INSERT INTO bookings (
            event_id,
            attendee_id,
            tickets_booked,
            total_price,
            status
        )
        VALUES ($1, $2, $3, $4, 'confirmed')
        RETURNING *;
    `;

    const bookingValues = [
        payload.event_id,
        payload.attendee_id,
        payload.tickets_booked,
        total_price
    ];

    const { rows: bookingRows } = await pool.query(
        bookingQuery,
        bookingValues
    );

    return bookingRows[0];
};



const getMyBookedEventDb = async (attendee_id: number) => {

    const query = `
        SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings AS b
        JOIN events AS e
        ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC;
    `;

    const { rows } = await pool.query(query, [attendee_id]);


    return rows;
};





const cancelBookingFromDb = async (payload: cancelBooking) => {

    const { userId, bookingId } = payload;

    // Check booking existence
    const { rows: bookingRows } = await pool.query(
        `SELECT * FROM bookings WHERE id = $1`,
        [bookingId]
    );

    if (bookingRows.length === 0) {
        throw new AppError(404, "Booking not found");
    }

    const booking = bookingRows[0];

    // Check ownership
    if (booking.attendee_id !== userId) {
        throw new AppError(403, "You are not authorized");
    }

    // Check already cancelled
    if (booking.status === "cancelled") {
        throw new AppError(409, "Booking already cancelled");
    }

    // Check event date
    const { rows: eventRows } = await pool.query(
        `SELECT date FROM events WHERE id = $1`,
        [booking.event_id]
    );

    if (new Date(eventRows[0].date) <= new Date()) {
        throw new AppError(400, "Event has already started");
    }

    const query = `
        UPDATE bookings
        SET status = 'cancelled',
            updated_at = NOW()
        WHERE id = $1
        RETURNING *;
    `;

    const { rows } = await pool.query(query, [bookingId]);

    // Restore available seats
    await pool.query(
        `UPDATE events
         SET available_seats = available_seats + $1
         WHERE id = $2`,
        [booking.tickets_booked, booking.event_id]
    );

    return rows[0];
};





export const bookingService = {

    bookEventIntoDb,
    getMyBookedEventDb,
    cancelBookingFromDb
}