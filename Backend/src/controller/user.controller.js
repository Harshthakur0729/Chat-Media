import userModel from "../modul/user.schema.js";
import redis from "../utils/redis.server.js";
import config from "../config/config.js";
import sgMail from "@sendgrid/mail";
import { v2 as cloudinary } from "cloudinary";

if (config.EMAIL_PASS) {
    sgMail.setApiKey(config.EMAIL_PASS);
}

const getCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
        maxAge: 30 * 24 * 60 * 60 * 1000,
    };
};

const validatePassword = (password) => {
    const regex = /^(?=.*[A-Z]).{8,}$/;
    return regex.test(password);
};

//  Send OTP
const sendOTP = async (email, otp) => {
    if (!config.EMAIL_USER || !config.EMAIL_PASS) return;

    const msg = {
        to: email,
        from: { name: "Chat App", email: config.EMAIL_USER },
        subject: "Reset Password OTP",
        html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Password Reset Request</h2>
          <p>Your OTP code is:</p>
          <h1 style="color: #007bff; letter-spacing: 5px;">${otp}</h1>
          <p>This code expires in 5 minutes.</p>
        </div>`,
    };
    await sgMail.send(msg);
};

// 1. REGISTER
export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (!validatePassword(password)) {
            return res.status(400).json({
                message: "Password must be at least 8 characters long and contain at least one uppercase letter."
            });
        }

        const userExist = await userModel.findOne({ $or: [{ email }, { name }] });
        if (userExist) {
            return res.status(409).json({ message: "User with this email or username already exists" });
        }

        const user = await userModel.create({
            name,
            email,
            password,
        });

        if (user) {
            const token = user.generateToken();
            const userObj = user.toObject();
            delete userObj.password;

            await redis.set(`ChatUser:${user._id}`, JSON.stringify(userObj), "EX", 3600);
            res.cookie("User_Token", token, getCookieOptions());

            return res.status(201).json({
                message: "User Registered Successfully",
                token,
                user: userObj,
            });
        }
    } catch (error) {
        console.error("Register Error:", error);
        return res.status(500).json({ message: "Server error" });
    }
};

// 2. LOGIN
export const login = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({ message: "All fields required" });
        }

        const user = await userModel.findOne({
            $or: [{ name: identifier }, { email: identifier }]
        });

        if (!user) return res.status(404).json({ message: "User not found" });

        // Use Schema method to check password
        const isMatch = await user.matchPassword(password);
        if (!isMatch) return res.status(401).json({ message: "Invalid Credentials" });

        user.isOnline = true;
        await user.save();

        const token = user.generateToken();
        const userObj = user.toObject();
        delete userObj.password;

        await redis.set(`ChatUser:${user._id}`, JSON.stringify(userObj), "EX", 3600);
        res.cookie("User_Token", token, getCookieOptions());

        return res.status(200).json({
            message: "Login successful",
            token,
            user: userObj,
        });
    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({ message: error.message });
    }
};

// 3. LOGOUT
export const logout = async (req, res) => {
    try {
        const { token, exp } = req.tokenData || {};
        console.log("logout user", req.user?._id);

        if (token && exp) {
            const timeRemaining = exp * 1000 - Date.now();
            const expireSeconds = Math.max(1, Math.floor(timeRemaining / 1000));
            await redis.set(`ChatUser_blacklist:${token}`, "true", "EX", expireSeconds);
        }
        if (req.user?._id) {
            await userModel.findByIdAndUpdate(req.user?._id, { isOnline: false });
        }
        res.clearCookie("User_Token", { ...getCookieOptions(), maxAge: 0 });
        return res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        console.error("Logout Error:", error);
        return res.status(500).json({ message: "Server error during logout" });
    }
};
// 4. FORGOT PASSWORD
export const forgot = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await userModel.findOne({ email });
        if (!user) return res.status(404).json({ message: "User not found" });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.resetPasswordOTP = otp;
        user.resetPasswordOTPExpire = Date.now() + 5 * 60 * 1000;
        await user.save();

        await sendOTP(email, otp);
        return res.status(200).json({ message: "OTP sent to your email" });
    } catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
};

// 5. RESET PASSWORD
export const resetPassword = async (req, res) => {
    try {
        const { identifier, otp, newPassword } = req.body;

        if (!identifier || !otp || !newPassword) {
            return res.status(400).json({ message: "All fields are required" });
        }

        // PASSWORD VALIDATION
        if (!validatePassword(newPassword)) {
            return res.status(400).json({
                message: "New Password must be at least 8 characters long and contain at least one uppercase letter."
            });
        }

        const user = await userModel.findOne({
            $or: [{ email: identifier }, { name: identifier }]
        });

        if (!user) return res.status(400).json({ message: "User not found" });
        if (user.resetPasswordOTP !== otp) return res.status(400).json({ message: "Invalid OTP" });
        if (Date.now() > user.resetPasswordOTPExpire) return res.status(400).json({ message: "OTP expired" });

        // Check if new password is same as old
        const isSame = await user.matchPassword(newPassword);
        if (isSame) return res.status(400).json({ message: "New password cannot be same as old password" });

        user.password = newPassword;
        user.resetPasswordOTP = undefined;
        user.resetPasswordOTPExpire = undefined;
        await user.save();

        return res.status(200).json({ message: "Password reset successful" });
    } catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
};

// 6. UPDATE PROFILE
export const updateProfile = async (req, res) => {
    try {
        const { name, email, bio, oldPassword, newPassword } = req.body;
        const userId = req.user._id;
        const user = await userModel.findById(userId);

        if (!user) return res.status(404).json({ message: "User not found" });

        if (name && name !== user.name) {
            const exists = await userModel.findOne({ name });
            if (exists) return res.status(400).json({ message: "Username already taken" });
            user.name = name;
        }

        if (email && email !== user.email) {
            const exists = await userModel.findOne({ email });
            if (exists) return res.status(400).json({ message: "Email already registered" });
            user.email = email;
        }

        if (bio) user.bio = bio;

        if (req.file) {
            if (user.picPublicId) {
                try { await cloudinary.uploader.destroy(user.picPublicId); } catch (e) { }
            }
            user.pic = req.file.path;
            user.picPublicId = req.file.filename;
        }

        if (newPassword) {
            if (!oldPassword) return res.status(400).json({ message: "Please provide old password" });

            const isMatch = await user.matchPassword(oldPassword);
            if (!isMatch) return res.status(400).json({ message: "Incorrect old password" });

            if (!validatePassword(newPassword)) {
                return res.status(400).json({
                    message: "New Password must be at least 8 characters long and contain at least one uppercase letter."
                });
            }

            user.password = newPassword;
        }

        const updatedUser = await user.save();
        const userData = updatedUser.toObject();
        delete userData.password;
        await redis.set(`ChatUser:${userId}`, JSON.stringify(userData), "EX", 3600);

        return res.status(200).json({ message: "Profile updated", user: userData });
    } catch (error) {
        console.error("Update Error:", error);
        return res.status(500).json({ message: "Server error" });
    }
};

// 7. DELETE PROFILE 
export const deleteProfile = async (req, res) => {
    try {
        const { comment } = req.body;
        if (comment !== "delete") return res.status(400).json({ message: 'Type "delete" to confirm' });

        const userId = req.user._id;
        await userModel.findByIdAndDelete(userId);
        res.clearCookie("User_Token", { ...getCookieOptions(), maxAge: 0 });
        await redis.del(`ChatUser:${userId}`);
        return res.status(200).json({ message: "Account deleted" });
    } catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
};
// 8. GET PROFILE 
export const getProfile = async (req, res) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });
        const cached = await redis.get(`ChatUser:${userId}`);
        if (cached) return res.status(200).json({ success: true, user: JSON.parse(cached) });
        const user = await userModel.findById(userId).select("-password");
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        await redis.set(`ChatUser:${userId}`, JSON.stringify(user), "EX", 3600);
        res.status(200).json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error" });
    }
};

// 9. Get All User 
export const getAllUser = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(400).json({ success: false, message: "User not authenticated" });
        }

        const keyword = req.query.search
            ? {
                $or: [
                    { name: { $regex: req.query.search, $options: "i" } },
                    { email: { $regex: req.query.search, $options: "i" } },
                ],
            }
            : {};

        const users = await userModel.find(keyword).find({ _id: { $ne: req.user._id } });

        res.status(200).json({
            success: true,
            count: users.length,
            users,
        });
    } catch (error) {
        console.error("Get all users error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};