import express from "express";
import { Isauth } from "../utils/isAuth.js";
import {
    accessChat,
    getChats,
    createGroup,
    updateGroup,
    addMember,
    removeMember,
    deleteGroup,
} from "../controller/chat.controller.js";
import { GroupPicUpload } from "../utils/cloudnary.service.js";

const router = express.Router();

// 1. Access/Create One-on-One Chat
router.route("/").post(Isauth, accessChat); // ✅ Updated function name

// 2. Fetch All Chats
router.route("/").get(Isauth, getChats);

// --- Group Chat Routes ---
router.route("/group").post(Isauth, createGroup);
router.route("/update/group").put(Isauth, GroupPicUpload.single("Group Profile Images"), updateGroup);
router.route("/add/member").put(Isauth, addMember);
router.route("/remove/member").put(Isauth, removeMember);
router.route("/group/delete").delete(Isauth, deleteGroup);
export default router;