import chatModel from "../modul/chat.schema.js";
import userModel from "../modul/user.schema.js";
import { cloudinary } from "../utils/cloudnary.service.js";

// 1. Access or Create 1-on-1 Chat
export const accessChat = async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: "UserId param not sent" });

    // Existing chat check
    let isChat = await chatModel.find({
        isGroupChat: false,
        $and: [
            { users: { $elemMatch: { $eq: req.user._id } } },
            { users: { $elemMatch: { $eq: userId } } },
        ],
    }).populate("users", "-password").populate("latestMessage");

    isChat = await userModel.populate(isChat, {
        path: "latestMessage.sender",
        select: "name pic email",
    });

    if (isChat.length > 0) {
        res.send(isChat[0]);
    } else {
        // Create new chat
        const chatData = {
            chatName: "sender", // Frontend handles actual name display
            isGroupChat: false,
            users: [req.user._id, userId],
        };

        try {
            const createdChat = await chatModel.create(chatData);
            const FullChat = await chatModel.findOne({ _id: createdChat._id }).populate("users", "-password");
            res.status(200).json(FullChat);
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    }
};

// 2. Get All Chats (🔥 UPDATED: Filters Empty Chats)
export const getChats = async (req, res) => {
    try {
        let results = await chatModel.find({ users: { $elemMatch: { $eq: req.user._id } } })
            .populate("users", "-password")
            .populate("groupAdmin", "-password")
            .populate("latestMessage")
            .sort({ updatedAt: -1 });

        results = await userModel.populate(results, {
            path: "latestMessage.sender",
            select: "name email pic bio"
        });
        res.status(200).json(results);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message });
    }
}

// 3. Create Group Chat
export const createGroup = async (req, res) => {
    try {
        if (!req.body.users || !req.body.name) {
            return res.status(400).json({ message: "Please Fill all the fields" });
        }

        let users = JSON.parse(req.body.users);

        if (users.length < 2) {
            return res.status(400).json({ message: "More than 2 users are required to form a group chat" });
        }

        users.push(req.user._id);

        const groupChat = await chatModel.create({
            chatName: req.body.name,
            users: users,
            isGroupChat: true,
            groupAdmin: req.user._id
        });

        const fullGroupChat = await chatModel.findOne({ _id: groupChat._id })
            .populate("users", "-password")
            .populate("groupAdmin", "-password");

        res.status(201).json(fullGroupChat);

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message });
    }
}

// 4. Update Group (Rename & Image)
export const updateGroup = async (req, res) => {
    try {
        const { chatId, chatName, groupBio } = req.body;

        if (!chatId) {
            return res.status(400).json({ message: "Chat ID is required" });
        }

        const chat = await chatModel.findById(chatId);

        if (!chat) {
            return res.status(404).json({ message: "Chat not found" });
        }

        if (req.file) {
            if (chat.groupPicPublicId) {
                try {
                    await cloudinary.uploader.destroy(chat.groupPicPublicId);
                } catch (error) {
                    console.error("Error deleting old image:", error);
                }
            }
            chat.groupPic = req.file.path;
            chat.groupPicPublicId = req.file.filename;
        }

        if (chatName) {
            chat.chatName = chatName;
        }
        if (groupBio) {
            chat.groupBio = groupBio;
        }

        const updatedChat = await chat.save();

        const fullChat = await chatModel.findOne({ _id: updatedChat._id })
            .populate("users", "-password")
            .populate("groupAdmin", "-password");

        res.status(200).json(fullChat);

    } catch (error) {
        console.log("Update Group Error:", error);
        res.status(500).json({ message: error.message });
    }
};

// 5. Add Member
export const addMember = async (req, res) => {
    try {
        const { chatId, userId } = req.body;

        if (!chatId || !userId) {
            return res.status(400).json({ message: "Chat ID and User ID are required" });
        }

        const added = await chatModel.findByIdAndUpdate(
            chatId,
            { $addToSet: { users: userId } },
            { new: true }
        )
            .populate("users", "-password")
            .populate("groupAdmin", "-password");

        if (!added) {
            return res.status(404).json({ message: "Chat not found" });
        }

        res.status(200).json(added);
    } catch (error) {
        console.log("Add Member Error:", error);
        res.status(500).json({ message: error.message });
    }
}

// 6. Remove Member
export const removeMember = async (req, res) => {
    try {
        const { chatId, userId } = req.body;

        if (!chatId || !userId) {
            return res.status(400).json({ message: "Chat ID and User ID are required" });
        }

        const removed = await chatModel.findByIdAndUpdate(
            chatId,
            { $pull: { users: userId } },
            { new: true }
        )
            .populate("users", "-password")
            .populate("groupAdmin", "-password");

        if (!removed) {
            return res.status(404).json({ message: "Chat not found" });
        }

        res.status(200).json(removed);
    } catch (error) {
        console.log("Remove Member Error:", error);
        res.status(500).json({ message: error.message });
    }
}

// 7. Get Group Details
export const getGroupDetails = async (req, res) => {
    try {
        const { chatId } = req.params;

        if (!chatId) {
            return res.status(400).json({ message: "Chat ID is required" });
        }

        const chat = await chatModel.findOne({
            _id: chatId,
            users: { $elemMatch: { $eq: req.user._id } }
        })
            .populate("users", "-password")
            .populate("groupAdmin", "-password")
            .populate("latestMessage");

        if (!chat) {
            return res.status(404).json({ message: "Chat not found or you are not a participant" });
        }

        res.status(200).json(chat);

    } catch (error) {
        console.log("Get Group Details Error:", error);
        res.status(500).json({ message: error.message });
    }
};

// 8. Delete Group
export const deleteGroup = async (req, res) => {
    try {
        const { chatId } = req.body;

        if (!chatId) {
            return res.status(400).json({ message: "Chat ID is required" });
        }

        const chat = await chatModel.findById(chatId);

        if (!chat) {
            return res.status(404).json({ message: "Chat not found" });
        }
        if (chat.groupAdmin.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Only the Group Admin can delete this group" });
        }

        if (chat.groupPicPublicId) {
            try {
                await cloudinary.uploader.destroy(chat.groupPicPublicId);
            } catch (error) {
                console.error("Error deleting group image:", error);
            }
        }

        await chatModel.findByIdAndDelete(chatId);
        res.status(200).json({ message: "Group deleted successfully", chatId: chatId });

    } catch (error) {
        console.log("Delete Group Error:", error);
        res.status(500).json({ message: error.message });
    }
};

