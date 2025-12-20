import mongoose from "mongoose";
import crypto from "crypto";

const algorithm = "aes-256-ctr";
const secretKey = process.env.MESSAGE_SECRET_KEY ? Buffer.from(process.env.MESSAGE_SECRET_KEY, "hex") : null;

const messageSchema = new mongoose.Schema({
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true, index: true },
    content: { type: String, trim: true, default: "" },
    attachments: [{
        url: { type: String, default: "" },
        public_id: { type: String, default: "" },
        fileType: { type: String, enum: ["image", "video", "audio", "none"], default: "none" }
    }],
    deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
}, { timestamps: true });

// Encryption Middleware (Save)
messageSchema.pre("save", function (next) {
    if (!this.content || !this.isModified("content") || !secretKey) return next();
    try {
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv(algorithm, secretKey, iv);
        const encrypted = Buffer.concat([cipher.update(this.content), cipher.final()]);
        this.content = `${iv.toString("hex")}:${encrypted.toString("hex")}`;
        next();
    } catch (err) { next(err); }
});

// Decryption Logic
messageSchema.methods.getDecryptedContent = function () {
    if (!this.content || !this.content.includes(":") || !secretKey) return this.content;
    try {
        const [ivHex, encryptedHex] = this.content.split(":");
        const iv = Buffer.from(ivHex, "hex");
        const encryptedText = Buffer.from(encryptedHex, "hex");
        const decipher = crypto.createDecipheriv(algorithm, secretKey, iv);
        const decrypted = Buffer.concat([decipher.update(encryptedText), decipher.final()]);
        return decrypted.toString();
    } catch (err) { return "Decryption error"; }
};

messageSchema.set('toJSON', {
    transform: (doc, ret) => {
        ret.content = doc.getDecryptedContent();
        return ret;
    }
});

const messageModel = mongoose.model("Message", messageSchema);
export default messageModel;