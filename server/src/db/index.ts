import { Pool } from 'pg';
import config from '../config';

const pool = new Pool({
    connectionString: config.database,
});

export const initDb = async () => {

    try {

        const res = await pool.query("SELECT-1");

        console.log("database successfully connected");

    } catch (error) {

        console.log("database connection failed", error);

    }

}