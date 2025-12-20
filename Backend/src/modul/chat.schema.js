import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
    chatName: { type: String, trim: true, required: function () { return this.isGroupChat; } },
    groupBio: { type: String, trim: true, default: "New Group ready, users enjoy your conversation." },
    groupPic: { type: String, default: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg" },
    groupPicPublicId: { type: String },
    isGroupChat: { type: Boolean, default: false },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    latestMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
    groupAdmin: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

const chatModel = mongoose.model("Chat", chatSchema);
export default chatModel;