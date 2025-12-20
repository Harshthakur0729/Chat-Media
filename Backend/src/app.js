import express from "express";
import userRoute from "./routing/user.router.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import config from "./config/config.js";
import chatRoute from "./routing/chat.router.js"
import msgRoute from "./routing/message.router.js";
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(cors({
    origin: config.ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use("/api", userRoute);
app.use("/api/chat", chatRoute);
app.use("/api/message", msgRoute);
export default app;