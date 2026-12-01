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

export const eventsService = {

    createEventIntoDb
}