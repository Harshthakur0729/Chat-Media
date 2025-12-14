import express from "express";
import userRoute from "./routing/user.router.js"
import cookieParser from "cookie-parser";
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());


app.use("/api", userRoute);

export default app; 