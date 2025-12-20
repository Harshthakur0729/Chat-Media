import http from "http"; // 1. HTTP module import karein
import app from "./src/app.js";
import config from "./src/config/config.js";
import connectDB from "./src/config/db.js";
import { initSocket } from "./src/utils/socket.io.js";
const server = http.createServer(app);

initSocket(server);
server.listen(config.PORT, () => {
    connectDB();
    console.log(`Server is running at http://localhost:${config.PORT}`);
});