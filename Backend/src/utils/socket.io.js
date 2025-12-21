import { Server } from "socket.io";
import User from "../modul/user.schema.js";
const userOnline = new Map();
export const initSocket = (server) => {
    const io = new Server(server, {
        pingTimeout: 60000,
        cors: {
            origin: process.env.ORIGIN ? [process.env.ORIGIN, "http://localhost:5173"] : ["http://localhost:5173"],
            methods: ["GET", "POST"],
            credentials: true,
        },
    });

    const getUserId = (user) => {
        if (!user) return null;
        return user._id ? String(user._id) : String(user);
    };

    io.on("connection", (socket) => {
        console.log("✅ Socket Connected:", socket.id);

        // 1. USER SETUP 
        socket.on("setup", async (userData) => {
            try {
                const userId = getUserId(userData);
                if (userId) {
                    socket.userId = userId;
                    socket.join(userId);
                    await User.findByIdAndUpdate(userId, { isOnline: true });
                    userOnline.set(userId, socket.id);
                    console.log(`👤 User Online: ${userId}`);
                    socket.broadcast.emit("user online", userId);
                    console.log(`👤 User Joined Personal Room: ${userData.name}`);
                    socket.emit("connected");
                }
            } catch (error) {
                console.error("❌ Setup Error:", error.message);
            }
        });

        // 2. JOIN CHAT ROOM 
        socket.on("join chat", (room) => {
            if (!room) return;
            socket.join(String(room));
            console.log("📂 User Joined Chat Room: " + room);
        });

        // 3. SENDING NEW MESSAGE (Updated for Point 7)
        socket.on("new message", (newMessageReceived) => {
            try {
                if (!newMessageReceived || !newMessageReceived.chat) return;

                const chat = newMessageReceived.chat;
                const senderId = getUserId(newMessageReceived.sender);

                if (!Array.isArray(chat.users)) return;

                chat.users.forEach((user) => {
                    const userId = getUserId(user);
                    if (!userId || userId === senderId) return;

                    socket.in(userId).emit("message recieved", newMessageReceived);
                });
            } catch (error) {
                console.error("❌ Error in new message socket:", error);
            }
        });

        // 4. MESSAGE DELETED FOR EVERYONE 
        socket.on("delete message", (payload) => {
            try {
                const { chatId, messageId, users } = payload;
                if (!Array.isArray(users)) return;

                users.forEach(user => {
                    const userId = getUserId(user);
                    if (userId) {
                        socket.in(userId).emit("message deleted", { chatId, messageId });
                    }
                });
            } catch (error) {
                console.error("❌ Error in delete message socket:", error);
            }
        });

        // 5. MESSAGE EDITED/UPDATED 
        socket.on("update message", (updatedMessage) => {
            try {
                if (!updatedMessage || !updatedMessage.chat) return;
                const chat = updatedMessage.chat;
                const senderId = getUserId(updatedMessage.sender);

                chat.users.forEach((user) => {
                    const userId = getUserId(user);
                    if (userId && userId !== senderId) {
                        socket.in(userId).emit("message updated", updatedMessage);
                    }
                });
            } catch (error) {
                console.error("❌ Error in update message socket:", error);
            }
        });

        // 6. GROUP UPDATES 
        socket.on("group updated", (chat) => {
            try {
                if (!chat?.users) return;
                chat.users.forEach(user => {
                    const userId = getUserId(user);
                    if (userId) socket.in(userId).emit("group updated", chat);
                });
            } catch (error) {
                console.error("❌ Error in group update:", error);
            }
        });

        // 7. REMOVED FROM GROUP (Point 8 logic)
        socket.on("remove member", (payload) => {
            try {
                const { userId, chatId } = payload;
                if (userId) {
                    // Receiver ko batana ki wo remove ho gaya hai taaki Sidebar se chat hat jaye
                    socket.in(String(userId)).emit("removed from group", chatId);
                }
            } catch (error) {
                console.error("❌ Error in remove member socket:", error);
            }
        });

        // 8. CHAT DELETED PERMANENTLY (Point 8 logic)
        socket.on("delete chat", (chatData) => {
            try {
                if (!chatData?.users) return;
                chatData.users.forEach(user => {
                    const userId = getUserId(user);
                    if (userId) socket.in(userId).emit("chat deleted", chatData._id);
                });
            } catch (error) {
                console.error("❌ Error in delete chat socket:", error);
            }
        });

        // 9. TYPING INDICATORS 
        socket.on("typing", (room) => {
            if (room) socket.in(String(room)).emit("typing");
        });

        socket.on("stop typing", (room) => {
            if (room) socket.in(String(room)).emit("stop typing");
        });

        // 10. DISCONNECT 
        socket.on("disconnect", async () => {
            if (socket.userId) {
                const matchingSockets = await io.in(socket.userId).fetchSockets();
                if (matchingSockets.length === 0) {
                    socket.broadcast.emit("user offline", socket.userId);
                    userOnline.delete(socket.userId);
                    await User.findByIdAndUpdate(socket.userId, { isOnline: false });
                    console.log(`👤 User Offline & DB Updated: ${socket.userId}`);
                } else {
                    console.log(`📱 User still has ${matchingSockets.length} active tab(s)`);
                }
            }
            console.log("⚠️ USER DISCONNECTED:", socket.id);
        });
    });
};