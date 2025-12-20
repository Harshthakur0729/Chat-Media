import express from "express";
import { login, logout, register, forgot, resetPassword, updateProfile, deleteProfile, getProfile, getAllUser } from "../controller/user.controller.js";
import { Isauth } from "../utils/isAuth.js";
import { upload } from "../utils/cloudnary.service.js";
const route = express.Router();

// user
route.post("/register", register);
route.post("/login", login);
route.get("/logout", Isauth, logout);

// password 
route.post("/forgot-password", forgot);
route.post("/reset-password", resetPassword);

// user get update delete 
route.get("/user/profile", Isauth, getProfile);
route.put("/update", Isauth, upload.single("ProfileImage"), updateProfile);
route.delete("/delete", Isauth, deleteProfile);
route.get("/user/all", Isauth, getAllUser)
export default route;