import { pool } from "../../db";
import { AppError } from "../../utils/AppError";
import { Event } from "./events.interface";



const createEventIntoDb = async (params: Event) => {

    const query = `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *;
  `;

    const values = [
        params.title,
        params.description,
        params.category,
        params.date,
        params.location,
        params.total_seats,
        params.price,
        params.organizer_id,
    ];

    const { rows } = await pool.query(query, values);
    return rows[0];
}

const getAllEventsFromDb = async () => {
    const query = `
        SELECT * FROM events
        ORDER BY created_at DESC;
    `;

    const { rows } = await pool.query(query);
    console.log(rows)

    return rows;
}

const getSingleEventFromDb = async (id: number) => {
    const query = `
        SELECT * FROM events
        WHERE id = $1;
    `;

    const result = await pool.query(query, [id]);



    if (result.rowCount === 0) {

        throw new Error("Invalid event id!");

    }

    return result.rows[0];
}


const updateEventFromDb = async (
    payload: any,
    event_id: number,
    organizer_id: number
) => {

    const allowedFields = [
        "title",
        "description",
        "category",
        "date",
        "location",
        "total_seats",
        "price"
    ];

    const fields = Object.keys(payload).filter((key) =>
        allowedFields.includes(key)
    );

    if (fields.length === 0) {
        throw new Error("At least one valid field is required!");
    }

    const setQuery = fields
        .map((field, index) => `${field} = $${index + 1}`)
        .join(", ");

    const values = fields.map((field) => payload[field]);

    values.push(event_id);

    values.push(organizer_id);

    const query = `
        UPDATE events
        SET ${setQuery}
        WHERE id = $${values.length - 1}
        AND organizer_id = $${values.length}
        RETURNING *;
    `;

    const { rows } = await pool.query(query, values);

    if (rows.length === 0) {
        throw new Error("Event not found or you are not authorized!");
    }

    return rows[0];
};


const deleteEventFromDb = async (
    event_id: number,
    organizer_id: number
) => {

    // Step 1: Check confirmed bookings
    const bookingQuery = `
        SELECT id
        FROM bookings
        WHERE event_id = $1
        AND status = 'confirmed'
        LIMIT 1;
    `;

    const { rows: bookingRows } = await pool.query(
        bookingQuery,
        [event_id]
    );

    if (bookingRows.length > 0) {
        throw new Error("Cannot delete event because it has confirmed bookings!");
    }

    // Step 2: Delete event
    const deleteQuery = `
        DELETE FROM events
        WHERE id = $1
        AND organizer_id = $2
        RETURNING *;
    `;

    const { rows } = await pool.query(
        deleteQuery,
        [event_id, organizer_id]
    );

    if (rows.length === 0) {
        throw new Error("Event not found or you are not authorized!");
    }

    return rows[0];
};

export const eventsService = {

    createEventIntoDb,
    getAllEventsFromDb,
    getSingleEventFromDb,
    updateEventFromDb,
    deleteEventFromDb
}