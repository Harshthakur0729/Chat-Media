import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
const userSchema = mongoose.Schema(
    {
        name: { type: String, required: true },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            trim: true,
            lowercase: true,
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                "Please fill a valid email address",
            ],
        },
        password: { type: String, required: true },
        pic: {
            type: String,
            default: "",
        },
        bio: { type: String, default: "Hii Im new member" },
        picPublicId: { type: String },
        isOnline: { type: Boolean, default: false },
        resetPasswordOTP: String,
        resetPasswordOTPExpire: Date,
    },
    { timestamps: true }
);

userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) {
        return next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});


userSchema.statics.hashPassword = async function (password) {
    if (!password) throw new Error("Password is required");
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    return hashedPassword;
};


userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.generateToken = function () {
    return jwt.sign(
        {
            id: this._id,
            name: this.name,
            email: this.email
        },
        config.JWT_SECRET,
        { expiresIn: "30d" }
    );
};
const userModel = mongoose.model("User", userSchema);
export default userModel;