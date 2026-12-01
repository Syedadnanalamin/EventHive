import { pool } from "../../db";
import { Event } from "./events.interface";



export async function createEventIntoDb(params: Event) {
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

export async function getAllEventsFromDb() {
    const query = `
        SELECT * FROM events
        ORDER BY created_at DESC;
    `;

    const { rows } = await pool.query(query);

    return rows;
}

export async function getSingleEventFromDb(id: number) {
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
export const eventsService = {

    createEventIntoDb,
    getAllEventsFromDb,
    getSingleEventFromDb
}