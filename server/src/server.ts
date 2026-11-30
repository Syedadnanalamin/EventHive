import app from "./app";
import config from "./config";
import { initDb } from "./db";

async function main() {

    try {
        await initDb();
        app.listen(config.port, () => {
            console.log("server is listeing to", config.port);
        })
    } catch (error) {
        console.log(error);
    }

}

main(); 