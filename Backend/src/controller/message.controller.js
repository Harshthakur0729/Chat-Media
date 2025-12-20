import messageModel from "../modul/message.schema.js";
import chatModel from "../modul/chat.schema.js";
import { v2 as cloudinary } from "cloudinary";

// 1. DELETE FOR ME (Single Message)
export const deleteForMeSingle = async (req, res) => {
    try {
        const { messageId } = req.params;
        if (!messageId) return res.status(400).json({ message: "Message ID is required" });

        await messageModel.findByIdAndUpdate(
            messageId,
            { $addToSet: { deletedFor: req.user._id } }
        );
        res.status(200).json({ message: "Message deleted for you" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 2. CLEAR CHAT (Delete all history for user)
export const clearChatForMe = async (req, res) => {
    try {
        const { chatId } = req.params;
        if (!chatId) return res.status(400).json({ message: "Chat ID is required" });

        await messageModel.updateMany(
            { chat: chatId },
            { $addToSet: { deletedFor: req.user._id } }
        );
        res.status(200).json({ message: "Chat cleared for you" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 3. DELETE FOR EVERYONE (Single Message - Sender Only)
export const deleteForEveryoneSingle = async (req, res) => {
    try {
        const { messageId } = req.params;
        const message = await messageModel.findById(messageId).populate("chat");

        if (!message) return res.status(404).json({ message: "Message not found" });
        if (message.sender.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        // Cloudinary cleanup
        if (message.attachments && message.attachments.length > 0) {
            const deleteFiles = message.attachments.map(file => {
                // public_id check taaki app crash na ho agar id na mile
                if (file.public_id) {
                    const resType = file.fileType === 'video' ? 'video' : 'image';
                    return cloudinary.uploader.destroy(file.public_id, { resource_type: resType });
                }
            });
            await Promise.all(deleteFiles.filter(Boolean)); // Filter taaki null promises handle ho jayein
        }

        const chatId = message.chat._id;

        // Check if this was the latest message
        const chat = await chatModel.findById(chatId);
        if (chat.latestMessage && chat.latestMessage.toString() === messageId) {
            const prevMsg = await messageModel.findOne({ chat: chatId, _id: { $ne: messageId } })
                .sort({ createdAt: -1 });
            await chatModel.findByIdAndUpdate(chatId, { latestMessage: prevMsg ? prevMsg._id : null });
        }

        await messageModel.findByIdAndDelete(messageId);

        res.status(200).json({ message: "Deleted for everyone", messageId, chatId, users: message.chat.users });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 4. DELETE GROUP PERMANENTLY (Admin Only)
export const deleteGroupPermanently = async (req, res) => {
    try {
        const { chatId } = req.body;

        if (!chatId) return res.status(400).json({ message: "Chat ID is required" });

        const chat = await chatModel.findById(chatId);
        if (!chat) return res.status(404).json({ message: "Chat not found" });

        if (chat.groupAdmin.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Only Admin can delete the group" });
        }

        const messages = await messageModel.find({ chat: chatId });

        const cloudinaryDeletePromises = [];
        messages.forEach((msg) => {
            if (msg.attachments && msg.attachments.length > 0) {
                msg.attachments.forEach((file) => {
                    if (file.public_id) {
                        const resType = file.fileType === 'video' ? 'video' : 'image';
                        cloudinaryDeletePromises.push(
                            cloudinary.uploader.destroy(file.public_id, { resource_type: resType })
                        );
                    }
                });
            }
        });
        await Promise.all(cloudinaryDeletePromises);
        await messageModel.deleteMany({ chat: chatId });
        await chatModel.findByIdAndDelete(chatId);

        res.status(200).json({ message: "Group and chat messages deleted permanently", chatId });

    } catch (error) {
        console.log("Group Delete Error:", error);
        res.status(500).json({ message: error.message });
    }
};

// 5. FETCH MESSAGES
export const allMessages = async (req, res) => {
    try {
        if (!req.params.chatId) return res.status(400).json({ message: "Chat ID required" });

        const messages = await messageModel.find({
            chat: req.params.chatId,
            deletedFor: { $ne: req.user._id }
        })
            .populate("sender", "name pic email")
            .populate("chat");

        const decryptedMessages = messages.map((msg) => {
            const msgObj = msg.toObject();
            msgObj.content = msg.getDecryptedContent();
            return msgObj;
        });

        res.status(200).json(decryptedMessages);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 6. SEND MESSAGE
export const sendMessage = async (req, res) => {
    try {
        const { content, chatId, attachments } = req.body;

        if (!chatId) return res.status(400).json({ message: "Chat ID required" });

        const newMessageData = {
            sender: req.user._id,
            content: content || "",
            chat: chatId,
            attachments: Array.isArray(attachments) ? attachments : []
        };

        let message = await messageModel.create(newMessageData);

        message = await message.populate("sender", "name pic");
        message = await message.populate("chat");
        message = await message.populate({ path: "chat.users", select: "name pic email" });

        await chatModel.findByIdAndUpdate(chatId, { latestMessage: message });

        const fullMessage = message.toObject();
        fullMessage.content = message.getDecryptedContent();

        res.status(201).json(fullMessage);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 7. UPDATE MESSAGE (Edit)
export const updateMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;

        if (!content) return res.status(400).json({ message: "Content required" });

        const message = await messageModel.findById(messageId);
        if (!message) return res.status(404).json({ message: "Message not found" });

        if (message.sender.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You can only edit your own messages" });
        }


        if (message.attachments && message.attachments.length > 0) {
            return res.status(400).json({ message: "Media messages cannot be edited" });
        }

        message.content = content;
        await message.save();

        const updatedMsgDoc = await messageModel.findById(messageId)
            .populate("sender", "name pic")
            .populate({
                path: "chat",
                populate: { path: "users", select: "name pic email" }
            });

        if (!updatedMsgDoc) return res.status(404).json({ message: "Message update failed" });

        const responseMsg = updatedMsgDoc.toObject();
        responseMsg.content = updatedMsgDoc.getDecryptedContent();

        // ✅ Frontend ko response do, fir frontend socket.emit("update message") karega
        res.status(200).json(responseMsg);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};