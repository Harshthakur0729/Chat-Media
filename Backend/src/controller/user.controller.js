import userModel from "../modul/user.schema.js";
import redis from "../utils/redis.server.js";
import config from "../config/config.js";
import sgMail from "@sendgrid/mail";
import { v2 as cloudinary } from "cloudinary";


// SendGrid Setup
if (config.EMAIL_PASS) {
    sgMail.setApiKey(config.EMAIL_PASS);
}

// Cookie Options
const getCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 Days
    };
};

// Send OTP Helper
const sendOTP = async (email, otp) => {
    if (!config.EMAIL_USER || !config.EMAIL_PASS) {
        throw new Error("Email credentials are missing in environment variables");
    }

    const msg = {
        to: email,
        from: {
            name: "Harshad Thakur",
            email: config.EMAIL_USER,
        },
        subject: "Reset Password OTP",
        text: `Your OTP code is ${otp}. It will expire in 5 min.`,
        html: `
        <div style="font-family: Arial, sans-serif; padding: 16px; border: 1px solid #eee;">
          <h2 style="color: #333;">Password Reset Request</h2>
          <p>Hello,</p>
          <p>You requested to reset your password. Here is your OTP code:</p>
          <h1 style="background: #f4f4f4; padding: 10px 20px; display: inline-block; letter-spacing: 5px; color: #007bff;">
            ${otp}
          </h1>
          <p>This code will expire in 5 minutes.</p>
          <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
        </div>
        `,
    };

    await sgMail.send(msg);
};

// 1. REGISTER
export const register = async (req, res) => {
    try {
        const { name, email, password, pic } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: "All fields are required" });
        }

        const userExist = await userModel.findOne({ $or: [{ email }, { name }] });
        if (userExist) {
            return res.status(400).json({ error: "User with this email or username already exists" });
        }

        const user = await userModel.create({
            name,
            email,
            password,
            pic,
        });

        if (user) {
            const token = user.generateToken();

            const userObj = user.toObject();
            delete userObj.password;
            await redis.set(`ChatUser:${user._id}`, JSON.stringify(userObj), "EX", 3600);

            res.cookie("User_Token", token, getCookieOptions());

            return res.status(201).json({
                message: "User Registered Successfully",
                token: token,
                user: userObj,
            });
        } else {
            return res.status(400).json({ error: "Failed to create user" });
        }
    } catch (error) {
        console.log("Register Error:", error);
        return res.status(500).json({ error: "Server error" });
    }
};

// 2. LOGIN
export const login = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({ error: "All fields required" });
        }

        const user = await userModel.findOne({
            $or: [{ name: identifier }, { email: identifier }]
        });

        if (!user) return res.status(404).json({ error: "User not found" });

        const isMatch = await user.matchPassword(password);
        if (!isMatch) return res.status(401).json({ error: "Invalid Credentials" });
        user.isOnline = true;
        await user.save();

        const token = user.generateToken();

        const userObj = user.toObject();
        delete userObj.password;
        await redis.set(`ChatUser:${user._id}`, JSON.stringify(userObj), "EX", 3600);

        res.cookie("User_Token", token, getCookieOptions());

        return res.status(200).json({
            message: "Login successful",
            token: token,
            user: userObj,
        });
    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({ error: error.message });
    }
};

// 3. LOGOUT
export const logout = async (req, res) => {
    try {
        const { token, exp } = req.tokenData || {};
        if (token && exp) {
            const timeRemaining = exp * 1000 - Date.now();
            const expireSeconds = Math.max(1, Math.floor(timeRemaining / 1000));
            await redis.set(`ChatUser_blacklist:${token}`, "true", "EX", expireSeconds);
        }
        res.clearCookie("User_Token", { ...getCookieOptions(), maxAge: 0 });
        return res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        console.error("Logout Error:", error);
        return res.status(500).json({ error: "Server error during logout" });
    }
};

// 4. FORGOT PASSWORD
export const forgot = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required" });

        const user = await userModel.findOne({ email });
        if (!user) return res.status(404).json({ message: "User not found" });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        user.resetPasswordOTP = otp;
        user.resetPasswordOTPExpire = Date.now() + 5 * 60 * 1000; // 5 mins

        await user.save();

        await sendOTP(email, otp);

        return res.status(200).json({ message: "OTP sent to your email" });
    } catch (error) {
        console.error("Forgot Password error:", error.message);
        return res.status(500).json({ error: "Server error during password reset" });
    }
};

// 5. RESET PASSWORD
export const resetPassword = async (req, res) => {
    try {
        const { identifier, otp, newPassword } = req.body;

        if (!identifier || !otp || !newPassword) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const user = await userModel.findOne({
            $or: [{ email: identifier }, { name: identifier }]
        });

        if (!user) return res.status(400).json({ message: "User not found" });

        if (user.resetPasswordOTP !== otp) {
            return res.status(400).json({ message: "Invalid OTP" });
        }

        if (Date.now() > user.resetPasswordOTPExpire) {
            return res.status(400).json({ message: "OTP expired" });
        }

        const isSamePassword = await user.matchPassword(newPassword);
        if (isSamePassword) {
            return res.status(400).json({ message: "New password cannot be same as old password" });
        }

        user.password = newPassword;
        user.resetPasswordOTP = undefined;
        user.resetPasswordOTPExpire = undefined;

        await user.save();

        return res.status(200).json({ message: "Password reset successful" });

    } catch (error) {
        console.error("Reset Password error:", error.message);
        return res.status(500).json({ error: "Server error during password reset" });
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
            const existingUser = await userModel.findOne({ name });
            if (existingUser) {
                return res.status(400).json({ message: "Username already taken" });
            }
            user.name = name;
        }

        if (email && email !== user.email) {
            const existingEmail = await userModel.findOne({ email });
            if (existingEmail) {
                return res.status(400).json({ message: "Email already registered" });
            }
            user.email = email;
        }

        if (bio !== undefined) {
            user.bio = bio;
        }

        if (req.file) {
            if (user.picPublicId) {
                try {
                    await cloudinary.uploader.destroy(user.picPublicId);
                } catch (err) {
                    console.log("Old image delete error (ignored):", err.message);
                }
            }

            user.pic = req.file.path;
            user.picPublicId = req.file.filename;
        }

        if (newPassword) {
            if (!oldPassword) {
                return res.status(400).json({ message: "Please provide old password to set a new one" });
            }

            const isMatch = await user.matchPassword(oldPassword);
            if (!isMatch) {
                return res.status(400).json({ message: "Incorrect old password" });
            }
            user.password = newPassword;
        }
        const updatedUser = await user.save();

        const userData = updatedUser.toObject();
        delete userData.password;
        await redis.set(`ChatUser:${userId}`, JSON.stringify(userData), "EX", 3600);

        return res.status(200).json({
            message: "Profile updated successfully",
            user: userData
        });

    } catch (error) {
        console.error("Update Profile Error:", error);
        return res.status(500).json({ error: "Server error during profile update" });
    }
};

// 7. DELETE PROFILE
export const deleteProfile = async (req, res) => {
    try {
        const { comment } = req.body;

        if (!comment) {
            return res.status(400).json({ error: "Comment is required to delete account" });
        }

        if (comment !== "delete") {
            return res.status(400).json({ error: 'To delete account, comment must be "delete"' });
        }

        const userId = req.tokenData?.id;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized: User not found in request" });
        }
        const deletedUser = await userModel.findByIdAndDelete(userId);
        if (!deletedUser) {
            return res.status(404).json({ error: "User not found" });
        }
        res.clearCookie("User_Token", {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            path: "/"
        });
        await redis.del(`user:${userId}`);

        return res.status(200).json({ message: "Account deleted successfully" });

    } catch (error) {
        console.error("Delete Account Error:", error.message);
        return res.status(500).json({ error: "Server error" });
    }
} 