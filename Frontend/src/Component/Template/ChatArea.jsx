import React, { useState, useEffect, useRef } from "react";
import { FaArrowLeft, FaPaperPlane, FaPaperclip, FaSmile, FaTimes, FaTrash, FaChevronDown, FaEdit, FaCheckDouble, FaTrashAlt, FaCheckSquare, FaSquare, FaFileAlt, FaVideo, FaMusic } from "react-icons/fa";
import { EllipsisVertical } from "lucide-react";
import API from "../Utils/API";
import io from "socket.io-client";
// 🚨 Emoji Mart hata kar Emoji Picker React use kiya hai
import EmojiPicker from 'emoji-picker-react';
import { toast } from "react-hot-toast";

const ENDPOINT = import.meta.env.VITE_BACKEND_SOCKET_URL;

const ChatArea = ({ chat, onBack, onOpenDetail }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [currentUser, setCurrentUser] = useState(null);
    const [showMenu, setShowMenu] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const [activeBubbleMenu, setActiveBubbleMenu] = useState(null);
    const [editingMsgId, setEditingMsgId] = useState(null);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    // Online/Offline Status
    const [onlineUsers, setOnlineUsers] = useState([]);
    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        const fileObjects = files.map(file => ({
            file,
            preview: URL.createObjectURL(file),
            type: file.type.split('/')[0],
            name: file.name
        }));
        setSelectedFiles(prev => [...prev, ...fileObjects]);
    };

    const removeFileFromSelection = (index) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    };

    // Selection Mode States
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedMsgs, setSelectedMsgs] = useState([]);
    const [bulkActionType, setBulkActionType] = useState(null);

    const socketRef = useRef(null);
    const scrollRef = useRef(null);
    const headerMenuRef = useRef(null);

    //  Click Outside Logic
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (headerMenuRef.current && !headerMenuRef.current.contains(event.target)) {
                setShowMenu(false);
            }
            if (!event.target.closest(".bubble-container")) {
                setActiveBubbleMenu(null);
            }
            // 🚨 Emoji picker class name change for outside click
            if (!event.target.closest(".emoji-trigger") && !event.target.closest(".EmojiPickerReact")) {
                setShowEmoji(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        socketRef.current = io(ENDPOINT);
        const setupUser = async () => {
            try {
                const { data } = await API.get("/user/profile");
                setCurrentUser(data.user);
                socketRef.current.emit("setup", data.user);
            } catch (err) { console.log(err); }
        };
        setupUser();
        // return () => socketRef.current.disconnect();
    }, []);

    useEffect(() => {
        if (!chat?._id || !socketRef.current) return;
        socketRef.current.emit("join chat", chat._id);
        fetchMessages();


        socketRef.current.on("user online", (userId) => {
            setOnlineUsers((prev) => [...new Set([...prev, userId])]);
        });

        socketRef.current.on("user offline", (userId) => {
            setOnlineUsers((prev) => prev.filter((id) => id !== userId));
        });

        socketRef.current.on("message recieved", (newMsg) => {
            if (newMsg.chat._id !== chat._id) return;
            setMessages(prev => prev.find(m => m._id === newMsg._id) ? prev : [...prev, newMsg]);
        });

        socketRef.current.on("message deleted", ({ messageId }) => {
            setMessages(prev => prev.filter(m => m._id !== messageId));
        });

        socketRef.current.on("message updated", (updatedMsg) => {
            const incomingChatId = updatedMsg.chat?._id || updatedMsg.chat;
            if (incomingChatId === chat._id) {
                setMessages((prev) => prev.map((m) => m._id === updatedMsg._id ? { ...m, ...updatedMsg, content: updatedMsg.content } : m));
            }
        });

        return () => {
            socketRef.current.off("message recieved");
            socketRef.current.off("message deleted");
            socketRef.current.off("message updated");
            socketRef.current.off("user online");
            socketRef.current.off("user offline");
        };
    }, [chat._id]);



    useEffect(() => {
        if (chat && !chat.isGroupChat && currentUser) {
            const otherUser = chat.users.find(u => u._id !== currentUser?._id);
            if (otherUser?.isOnline) {
                setOnlineUsers(prev => [...new Set([...prev, otherUser._id])]);
            } else {
                setOnlineUsers(prev => prev.filter(id => id !== otherUser?._id));
            }
        }
    }, [chat?._id, currentUser?._id]);
    const fetchMessages = async () => {
        try {
            const res = await API.get(`/message/${chat._id}`);
            const filtered = res.data.filter(m => !m.deletedFor.includes(currentUser?._id));
            setMessages(filtered);
        } catch (err) { console.log(err); }
    };

    const getStatusText = () => {
        if (!chat) return "";
        if (chat.isGroupChat) {
            const onlineMembersCount = chat.users.filter(
                u => u._id !== currentUser?._id && onlineUsers.includes(u._id)
            ).length;
            return onlineMembersCount > 0 ? `${onlineMembersCount} online` : "offline";
        } else {
            const otherUser = chat.users.find(u => u._id !== currentUser?._id);
            if (!otherUser) return "offline";
            const isOnline = onlineUsers.includes(otherUser?._id)
            return isOnline ? "online" : "offline";
        }
    };

    const toggleSelect = (id) => {
        setSelectedMsgs(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleSelectAll = () => {
        if (selectedMsgs.length === messages.length) setSelectedMsgs([]);
        else setSelectedMsgs(messages.map(m => m._id));
    };

    const handleBulkDelete = async () => {
        if (selectedMsgs.length === 0) return;
        const hasReceiverMsg = messages.some(m => selectedMsgs.includes(m._id) && m.sender._id !== currentUser._id);
        const finalType = (bulkActionType === 'permanent' && !hasReceiverMsg) ? 'everyone' : 'me';
        try {
            for (const msgId of selectedMsgs) {
                if (finalType === 'everyone') {
                    await API.delete(`/message/delete/everyone/${msgId}`);
                    socketRef.current.emit("delete message", { chatId: chat._id, messageId: msgId, users: chat.users });
                } else {
                    await API.put(`/message/delete/me/${msgId}`);
                }
            }
            setMessages(prev => prev.filter(m => !selectedMsgs.includes(m._id)));
            toast.success("Action complete");
            setIsSelectionMode(false);
            setSelectedMsgs([]);
        } catch (err) { toast.error("Action failed"); }
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() && selectedFiles.length === 0) return;
        if (editingMsgId) {
            try {
                const { data } = await API.put(`/message/update/${editingMsgId}`, { content: newMessage });
                socketRef.current.emit("update message", data);
                setMessages(prev => prev.map(m => m._id === editingMsgId ? { ...data, content: newMessage } : m));
                setEditingMsgId(null); setNewMessage("");
                return;
            } catch (err) { toast.error("Update failed"); return; }
        }

        let uploadedAttachments = [];
        if (selectedFiles.length > 0) {
            setUploading(true);
            for (const item of selectedFiles) {
                const formData = new FormData();
                formData.append("file", item.file);
                formData.append("upload_preset", import.meta.env.VITE_UPLOAD_PRESET);
                try {
                    const res = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUD_NAME}/upload`, { method: "POST", body: formData });
                    const fData = await res.json();
                    if (fData.secure_url) {
                        uploadedAttachments.push({
                            url: fData.secure_url,
                            public_id: fData.public_id,
                            fileType: item.type === "application" ? "none" : item.type
                        });
                    }
                } catch (e) { toast.error("Upload failed"); }
            }
            setUploading(false);
        }

        try {
            const { data } = await API.post("/message", {
                content: newMessage,
                chatId: chat._id,
                attachments: uploadedAttachments
            });
            socketRef.current.emit("new message", data);
            setMessages(prev => [...prev, data]);
            setNewMessage(""); setSelectedFiles([]); setShowEmoji(false);
        } catch (err) { toast.error("Send failed"); }
    };

    const handleDeleteEveryone = async (msg) => {
        if (!((new Date() - new Date(msg.createdAt)) / 60000 < 5)) return toast.error("Time up!");
        try {
            await API.delete(`/message/delete/everyone/${msg._id}`);
            socketRef.current.emit("delete message", { chatId: chat._id, messageId: msg._id, users: chat.users });
            setMessages(prev => prev.filter(m => m._id !== msg._id));
        } catch (err) { console.log(err); }
    };

    const handleDeleteForMe = async (msgId) => {
        try {
            await API.put(`/message/delete/me/${msgId}`);
            setMessages(prev => prev.filter(m => m._id !== msgId));
        } catch (err) { console.log(err); }
    };

    useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

    // 🚨 Emoji select handler
    const onEmojiClick = (emojiData) => {
        setNewMessage((prev) => prev + emojiData.emoji);
    };

    return (
        <div className="flex flex-col h-full w-full bg-[#0b141a] relative overflow-hidden">

            {/* HEADER SECTION */}
            <div className="h-16 bg-[#202c33] flex items-center justify-between px-4 shrink-0 z-[60] border-b border-gray-800">
                <div className="flex items-center gap-3 min-w-0">
                    <FaArrowLeft className="md:hidden text-gray-400 cursor-pointer" onClick={onBack} />
                    <img src={chat.isGroupChat ? chat.groupPic : chat.users.find(u => u._id !== currentUser?._id)?.pic} className="w-10 h-10 rounded-full cursor-pointer object-cover border border-gray-700 shrink-0" onClick={onOpenDetail} />

                    <div className="flex flex-col cursor-pointer min-w-0" onClick={onOpenDetail}>



                        <span className="text-white font-medium truncate">{chat.isGroupChat ? chat.chatName : chat.users.find(u => u._id !== currentUser?._id)?.name}</span>
                        <span className={`text-[11px] truncate italic ${getStatusText() === "online" || getStatusText().includes("online") ? "text-[#00a884]" : "text-gray-400"}`}>
                            {getStatusText()}
                        </span>




                    </div>
                </div>
                <div className="relative" ref={headerMenuRef}>
                    <EllipsisVertical size={30} className="text-gray-400 cursor-pointer p-1 hover:bg-[#2a3942] rounded-full transition" onClick={() => setShowMenu(!showMenu)} />
                    {showMenu && (
                        <div className="absolute right-0 top-10 w-56 bg-[#233138] shadow-2xl rounded py-2 text-sm text-gray-200 z-[100] border border-gray-700">
                            <p className="px-4 py-3 hover:bg-[#111b21] cursor-pointer" onClick={() => { onOpenDetail(); setShowMenu(false); }}>{chat.isGroupChat ? "Group Details" : "View Profile"}</p>
                            <p className="px-4 py-3 hover:bg-[#111b21] cursor-pointer" onClick={() => { onBack(); setShowMenu(false); }}>Close Chat</p>
                            <p className="px-4 py-3 hover:bg-[#111b21] cursor-pointer border-t border-gray-700" onClick={() => { API.put(`/message/clear/${chat._id}`).then(() => setMessages([])); setShowMenu(false); }}>Clear All Chat</p>
                            <p className="px-4 py-3 hover:bg-[#111b21] cursor-pointer" onClick={() => { setIsSelectionMode(true); setBulkActionType('permanent'); setShowMenu(false); }}>Delete Permanent</p>
                            <p className="px-4 py-3 hover:bg-[#111b21] cursor-pointer" onClick={() => { setIsSelectionMode(true); setBulkActionType('forme'); setShowMenu(false); }}>Delete Messages</p>
                            <p className="px-4 py-3 hover:bg-[#111b21] cursor-pointer text-red-400 border-t border-gray-700" onClick={() => setShowMenu(false)}>Cancel</p>
                        </div>
                    )}
                </div>
            </div>

            {/* SELECTION BAR */}
            {isSelectionMode && (
                <div className="bg-[#111b21] h-12 flex items-center justify-between px-4 border-b border-gray-800 shrink-0 z-50">
                    <div className="flex items-center gap-4 text-white">
                        <FaTimes className="text-gray-500 cursor-pointer" onClick={() => { setIsSelectionMode(false); setSelectedMsgs([]); }} />
                        <span className="text-sm">{selectedMsgs.length} Selected</span>
                    </div>
                    <div className="flex items-center gap-6">
                        <span className="text-[#00a884] text-xs font-bold cursor-pointer hover:underline" onClick={handleSelectAll}>{selectedMsgs.length === messages.length ? "Deselect All" : "Select All"}</span>
                        <FaTrash className="text-red-500 cursor-pointer text-sm" onClick={handleBulkDelete} />
                    </div>
                </div>
            )}

            {/* MESSAGES AREA */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar" style={{ backgroundImage: "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')", backgroundBlendMode: 'overlay' }}>
                {messages.map((m) => {
                    const isSender = m.sender._id === currentUser?._id;
                    const isSelected = selectedMsgs.includes(m._id);
                    return (
                        <div key={m._id} className={`flex items-center gap-2 ${isSender ? "justify-end" : "justify-start"}`}>
                            {isSelectionMode && <div onClick={() => toggleSelect(m._id)} className="cursor-pointer">{isSelected ? <FaCheckSquare className="text-[#00a884] text-xl" /> : <FaSquare className="text-gray-600 text-xl" />}</div>}
                            <div className={`max-w-[85%] p-2 rounded-lg relative group bubble-container ${isSender ? "bg-[#005c4b] rounded-tr-none" : "bg-[#202c33] rounded-tl-none"}`}>
                                {Array.isArray(m.attachments) && m.attachments.map((file, i) => (
                                    <div key={i} className="mb-1">
                                        {file.fileType === "image" ? <img src={file.url} className="rounded max-h-60 w-full object-cover" /> : file.fileType === "video" ? <video src={file.url} className="rounded max-h-60 w-full" muted /> : file.url && <div className="bg-black/20 p-2 rounded flex items-center gap-2 text-xs text-white"><FaFileAlt /> Doc File</div>}
                                    </div>
                                ))}
                                <div className="flex items-start justify-between gap-3">
                                    <p className="text-white text-sm whitespace-pre-wrap break-words">{m.content}</p>
                                    {!isSelectionMode && (
                                        <div className="relative">
                                            <FaChevronDown className="text-gray-400 text-[10px] cursor-pointer mt-1 lg:opacity-0 group-hover:opacity-100" onClick={() => setActiveBubbleMenu(activeBubbleMenu === m._id ? null : m._id)} />
                                            {activeBubbleMenu === m._id && (
                                                <div className="absolute right-0 top-6 w-32 bg-[#233138] rounded shadow-lg z-[70] py-1 border border-gray-700">
                                                    {isSender && !m.attachments?.length && <p className="px-3 py-2 hover:bg-[#111b21] cursor-pointer text-xs font-bold text-[#00a884]" onClick={() => { setNewMessage(m.content); setEditingMsgId(m._id); setActiveBubbleMenu(null); }}>Update</p>}
                                                    {isSender && <p className="px-3 py-2 hover:bg-[#111b21] cursor-pointer text-xs text-red-400" onClick={() => handleDeleteEveryone(m)}>Everyone</p>}
                                                    <p className="px-3 py-2 hover:bg-[#111b21] cursor-pointer text-xs" onClick={() => handleDeleteForMe(m._id)}>For Me</p>
                                                    <p className="px-3 py-2 hover:bg-[#111b21] cursor-pointer text-xs" onClick={() => setActiveBubbleMenu(null)}>Cancel</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                {/* Bottom Right Loading & Time */}
                                <div className="flex items-center justify-end gap-1 mt-1">
                                    <span className="text-[9px] text-gray-300">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    {isSender && (
                                        uploading && m === messages[messages.length - 1] ? (
                                            <div className="w-2 h-2 border-t-transparent border-white border-2 rounded-full animate-spin"></div>
                                        ) : <FaCheckDouble className="text-[9px] text-blue-400" />
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={scrollRef} />
            </div>

            {/* PREVIEW SECTION */}
            {selectedFiles.length > 0 && (
                <div className="bg-[#111b21] p-3 flex gap-4 overflow-x-auto border-t border-gray-800 shrink-0">
                    {selectedFiles.map((item, index) => (
                        <div key={index} className="relative w-20 h-20 shrink-0 bg-[#202c33] rounded-lg border border-gray-700 flex items-center justify-center">
                            {item.type === "image" ? <img src={item.preview} className="w-full h-full object-cover rounded-lg" /> : item.type === "video" ? <FaVideo className="text-2xl text-blue-400" /> : item.type === "audio" ? <FaMusic className="text-2xl text-pink-400" /> : <FaFileAlt className="text-2xl text-gray-400" />}
                            <button onClick={() => removeFileFromSelection(index)} className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 text-[8px] text-white"><FaTimes /></button>
                        </div>
                    ))}
                </div>
            )}

            {/* INPUT BAR */}
            {!isSelectionMode && (
                <div className="h-16 bg-[#202c33] flex items-center px-4 gap-3 z-50">
                    <FaSmile className="text-gray-400 text-xl cursor-pointer emoji-trigger shrink-0" onClick={() => setShowEmoji(!showEmoji)} />

                    {/* 🚨 Updated Emoji Picker Component */}
                    {showEmoji && (
                        <div className="absolute bottom-20 left-4 z-50">
                            <EmojiPicker
                                onEmojiClick={onEmojiClick}
                                theme="dark"
                                searchDisabled={false}
                                skinTonesDisabled={true}
                                width={300}
                                height={400}
                            />
                        </div>
                    )}

                    <label className="cursor-pointer shrink-0"><FaPaperclip className="text-gray-400 text-xl" /><input type="file" hidden multiple onChange={handleFileChange} /></label>
                    <input className="flex-1 bg-[#2a3942] outline-none rounded-lg py-2 px-4 text-sm text-white" placeholder={editingMsgId ? "Edit..." : "Type a message..."} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !uploading && handleSendMessage()} />
                    <button onClick={handleSendMessage} disabled={uploading} className="bg-[#00a884] p-3 rounded-full shrink-0">
                        {editingMsgId ? <FaCheckDouble className="text-[#111b21]" /> : <FaPaperPlane className="text-[#111b21]" />}
                    </button>
                </div>
            )}
        </div>
    );
};

export default ChatArea;