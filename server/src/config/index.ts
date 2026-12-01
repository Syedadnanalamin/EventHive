import dotenv from 'dotenv';
import path from 'path';

dotenv.config({

    path: path.join(process.cwd(), ".env")
})

const config = {

    port: process.env.PORT,
    database: process.env.DATABASE_URL,
    jwt_sicret: process.env.JWT_SICRET as string
}
export default config; 