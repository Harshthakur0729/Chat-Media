import jwt from "jsonwebtoken";
import userModel from "../modul/user.schema.js";
import redis from "../utils/redis.server.js";

export const Isauth = async (req, res, next) => {
    try {
        const token = req.cookies?.User_Token || req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({ error: "Unauthorized access, please login first" });
        }

        const isTokenBlackListed = await redis.get(`ChatUser_blacklist:${token}`);
        if (isTokenBlackListed) {
            return res.status(401).json({ error: "Token is blacklisted. Please login again." });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded || !decoded.id) {
            return res.status(401).json({ error: "Invalid token, please login again" });
        }

        let userData = await redis.get(`ChatUser:${decoded.id}`);
        let user;

        if (userData) {
            user = JSON.parse(userData);
        } else {
            user = await userModel.findById(decoded.id).select("-password");

            if (!user) {
                return res.status(401).json({ error: "User not found, unauthorized" });
            }

            await redis.set(`ChatUser:${decoded.id}`, JSON.stringify(user), "EX", 3600);
        }

        req.user = user;
        req.tokenData = { token, ...decoded };

        next();

    } catch (error) {
        console.error("Authentication error:", error.message);
        return res.status(401).json({ error: "Invalid or expired token" });
    }
};