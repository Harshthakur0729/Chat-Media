import express from "express";
import { login, logout, register, forgot, resetPassword, updateProfile, deleteProfile } from "../controller/user.controller.js";
import { Isauth } from "../utils/isAuth.js";
import { upload } from "../utils/cloudnary.service.js";
const route = express.Router();

route.post("/register", register);
route.post("/login", login);
route.get("/logout", Isauth, logout);
route.post("/forgot-password", forgot);
route.post("/reset-password", resetPassword);

route.put("/update", Isauth, upload.single("ProfileImage"), updateProfile)
route.delete("/delete", Isauth, deleteProfile)
export default route;