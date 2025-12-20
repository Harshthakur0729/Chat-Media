import express from "express";
import { Isauth } from "../utils/isAuth.js"; // Aapka authentication middleware
import {
    sendMessage,
    allMessages,
    deleteForMeSingle,
    clearChatForMe,
    deleteForEveryoneSingle,
    deleteGroupPermanently,
    updateMessage
} from "../controller/message.controller.js";

const router = express.Router();

// 1. Send Message
router.route("/").post(Isauth, sendMessage);

// 2. Fetch All Messages (Chat ID ke base par)
router.route("/:chatId").get(Isauth, allMessages);

// 3. Delete Single Message For Me (Sirf user ke liye hide hoga)
router.route("/delete/me/:messageId").put(Isauth, deleteForMeSingle);

// 4. Clear Entire Chat For Me (Puri chat history hide hogi user ke liye)
router.route("/clear/:chatId").put(Isauth, clearChatForMe);

// 5. Delete Single Message For Everyone (Sirf Sender kar sakta hai, DB + Cloudinary se delete)
router.route("/delete/everyone/:messageId").delete(Isauth, deleteForEveryoneSingle);

// 6. Delete Group Permanently (Sirf Admin kar sakta hai - Pura Group + Messages + Media delete)
router.route("/group/delete").delete(Isauth, deleteGroupPermanently);
router.route("/update/:messageId").put(Isauth, updateMessage);
export default router;