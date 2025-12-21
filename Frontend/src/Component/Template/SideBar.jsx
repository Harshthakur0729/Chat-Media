import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaEllipsisV, FaSearch, FaTrashAlt, FaArrowLeft, FaTimes, FaCheck, FaBars } from "react-icons/fa";
import API from "../Utils/API";
import { decryptMessage, encryptMessage } from "../Utils/encryption";
import { toast } from "react-hot-toast";
import Swal from "sweetalert2";
import io from "socket.io-client";
const ENDPOINT = import.meta.env.VITE_BACKEND_SOCKET_URL;
let socket;

const Sidebar = ({ selectedChat, onSelectChat, isSidebarOpen, setIsSidebarOpen }) => {
    const navigate = useNavigate();
    const [chats, setChats] = useState([]);
    const [search, setSearch] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [showGroupPanel, setShowGroupPanel] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [groupSearch, setGroupSearch] = useState("");
    const [groupSearchResults, setGroupSearchResults] = useState([]);
    const [selectedUsers, setSelectedUsers] = useState([]);
    const [showSettings, setShowSettings] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);

    //  LocalStorage Helpers 
    const getVisibleChatIds = () => {
        const encryptedData = localStorage.getItem("visibleChats");
        if (!encryptedData) return [];

        if (encryptedData.startsWith("[")) {
            try {
                return JSON.parse(encryptedData);
            } catch (e) { return []; }
        }
        try {
            const decryptedString = decryptMessage(encryptedData);
            if (!decryptedString || decryptedString === encryptedData) return [];
            return JSON.parse(decryptedString || "[]");
        } catch (error) {
            console.error("Decryption failed for Sidebar IDs:", error);
            return [];
        }
    }



    const saveChatIdToLocal = (id) => {
        const ids = getVisibleChatIds();
        if (!ids.includes(id)) {
            const updatedIds = [...ids, id];

            const encryptID = encryptMessage(JSON.stringify(updatedIds));
            localStorage.setItem("visibleChats", encryptID);
        }
    };

    const removeChatIdFromLocal = (id) => {
        const ids = getVisibleChatIds();
        const updatedIds = ids.filter(chatId => chatId !== id);
        if (updatedIds.length === 0) {
            localStorage.removeItem("visibleChats");
        }
        const encryptedIds = encryptMessage(JSON.stringify(updatedIds));
        localStorage.setItem("visibleChats", encryptedIds);
    };

    const handleLogout = async () => {
        try {
            await API.get("/user/logout");
            if (socket) {
                socket.disconnect();
            }

            localStorage.removeItem("Token");

            window.location.href = "/login";
        } catch (err) {
            console.error("Logout Error:", err);
            localStorage.removeItem("Token");
            window.location.href = "/login";
        }
    };


    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const profileRes = await API.get("/user/profile");
                if (profileRes.data.success) {
                    const user = profileRes.data.user;
                    setCurrentUser(user);
                    socket = io(ENDPOINT);
                    socket.emit("setup", user);
                }
                fetchChats();
            } catch (err) {
                toast.error("Session expired!");
                handleLogout();
            }
        };
        fetchInitialData();
        return () => { if (socket) socket.disconnect(); };
    }, []);

    useEffect(() => {
        if (!socket) return;
        socket.on("message recieved", (newMessage) => {
            if (!newMessage.chat.isGroupChat) saveChatIdToLocal(newMessage.chat._id);
            fetchChats();
        });
        socket.on("removed from group", (chatId) => {
            setChats(prev => prev.filter(c => c._id !== chatId));
            if (selectedChat?._id === chatId) onSelectChat(null);
        });
        return () => {
            socket.off("message recieved");
            socket.off("removed from group");
        };
    }, [currentUser, selectedChat]);

    const fetchChats = async () => {
        try {
            const { data } = await API.get("/chat");
            const visibleIds = getVisibleChatIds();
            const filteredData = data.filter(chat => chat.isGroupChat || visibleIds.includes(chat._id));
            const formatted = filteredData.map(c => ({
                ...c,
                latestMessage: c.latestMessage ? { ...c.latestMessage, content: decryptMessage(c.latestMessage.content) } : null
            }));
            setChats(formatted);
        } catch (err) { setChats([]); }
    };

    const getDisplayMessage = (chat) => {
        if (!chat.latestMessage) return "Tap to start chat";
        const isMsgDeletedForMe = chat.latestMessage.deletedFor?.includes(currentUser?._id);
        if (isMsgDeletedForMe) return "Tap to chat";
        let content = chat.latestMessage.content || "Media file";
        let senderName = "";
        if (chat.isGroupChat && chat.latestMessage.sender?._id !== currentUser?._id) {
            senderName = `${chat.latestMessage.sender?.name || "User"}: `;
        }
        return (senderName + content).length > 12 ? (senderName + content).substring(0, 12) + "..." : (senderName + content);
    };

    const handleSearch = async (query) => {
        setSearch(query);
        if (!query) return setSearchResults([]);
        try {
            const { data } = await API.get(`/user/all?search=${query}`);
            setSearchResults(data.users || []);
        } catch (err) { console.error(err); }
    };

    const addNewChatToSidebar = async (userId) => {
        try {
            const { data } = await API.post("/chat", { userId });
            saveChatIdToLocal(data._id);
            await fetchChats();
            onSelectChat(data);
            setSearch("");
            setSearchResults([]);
            if (window.innerWidth < 768) setIsSidebarOpen(false);
            toast.success("Chat added");
        } catch (err) { toast.error("Error starting chat"); }
    };

    const handleGroupSearch = async (query) => {
        setGroupSearch(query);
        if (!query) return setGroupSearchResults([]);
        try {
            const { data } = await API.get(`/user/all?search=${query}`);
            setGroupSearchResults(data.users || []);
        } catch (err) { console.error(err); }
    };

    const handleSelectUserForGroup = (user) => {
        if (selectedUsers.find(u => u._id === user._id)) {
            setSelectedUsers(selectedUsers.filter(u => u._id !== user._id));
        } else {
            setSelectedUsers([...selectedUsers, user]);
        }
    };

    const handleCreateGroup = async () => {
        if (!groupName || selectedUsers.length < 2) return toast.error("Need name & 2+ members");
        try {
            const { data } = await API.post("/chat/group", {
                name: groupName,
                users: JSON.stringify(selectedUsers.map(u => u._id))
            });
            fetchChats();
            setShowGroupPanel(false);
            setGroupName("");
            setSelectedUsers([]);
            onSelectChat(data);
            toast.success("Group created!");
        } catch (err) { toast.error("Creation failed"); }
    };

    const handleDeleteSidebarChat = async (e, chatId) => {
        e.stopPropagation();
        const result = await Swal.fire({
            title: 'Remove User?',
            text: "User Removed from Sidebar",
            icon: 'warning',
            background: '#233138',
            color: '#fff',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Yes, Remove'
        });

        if (result.isConfirmed) {
            removeChatIdFromLocal(chatId);
            setChats(prev => prev.filter(c => c._id !== chatId));
            if (selectedChat?._id === chatId) onSelectChat(null);
            toast.success("Removed from Sidebar");
        }
    };

    return (
        <div className={`flex flex-col h-full bg-[#111b21] relative overflow-hidden border-r border-gray-800 transition-all duration-300 ${isSidebarOpen ? "w-full" : "w-[60px]"}`}>

            {/* Header Area */}
            <div className={`p-4 bg-[#202c33] flex items-center h-16 shrink-0 border-b border-gray-800/50 ${isSidebarOpen ? "justify-between" : "justify-center"}`}>
                {isSidebarOpen ? (
                    <>
                        <div className="flex items-center gap-3 animate-in fade-in duration-300">
                            <img src={currentUser?.pic} className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80" onClick={() => navigate("/profile")} />
                            <span className="font-semibold text-sm text-gray-100 truncate w-24 lg:w-auto">{currentUser?.name || "User"}</span>
                        </div>
                        <div className="flex items-center gap-4">
                            {/* CLOSE BUTTON */}
                            <FaTimes
                                className="text-gray-400 cursor-pointer hover:text-white transition-all text-lg"
                                onClick={() => setIsSidebarOpen(false)}
                            />
                            <FaEllipsisV className="text-gray-400 cursor-pointer hover:text-white" onClick={() => setShowSettings(!showSettings)} />
                        </div>
                    </>
                ) : (
                    /*  SIDEBAR OPEN BUTTON */
                    <div className="flex justify-center items-center w-full animate-in slide-in-from-left duration-300">
                        <FaBars
                            className="text-gray-400 cursor-pointer hover:text-[#00a884] text-xl transition-colors"
                            onClick={() => setIsSidebarOpen(true)}
                            title="Open Sidebar"
                        />
                    </div>
                )}
            </div>

            {isSidebarOpen && (
                <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in duration-500">

                    {/* Settings Dropdown */}
                    {showSettings && (
                        <div className="absolute right-4 top-14 w-44 bg-[#233138] rounded shadow-2xl py-2 z-50 border border-gray-700">
                            <div className="px-4 py-2 hover:bg-[#111b21] text-sm text-gray-200 cursor-pointer" onClick={() => navigate("/profile")}>Profile</div>
                            <div className="px-4 py-2 hover:bg-[#111b21] text-sm text-red-400 cursor-pointer" onClick={handleLogout}>Logout</div>
                        </div>
                    )}

                    {/* Search Section */}
                    <div className="px-3 py-2">
                        <div className="bg-[#202c33] flex items-center px-4 py-2 rounded-lg text-sm focus-within:bg-[#2a3942] transition-all">
                            <FaSearch className="text-gray-400 mr-4" />
                            <input type="text" placeholder="Search to message..." className="bg-transparent outline-none w-full text-white" value={search} onChange={(e) => handleSearch(e.target.value)} />
                        </div>
                    </div>

                    <div className="px-3 pb-2 border-b border-gray-800">
                        <button onClick={() => setShowGroupPanel(true)} className="w-full bg-[#00a884] py-2 rounded text-black font-bold text-[11px] uppercase transition hover:bg-[#06cf9c]">New Group</button>
                    </div>

                    {/* Chat List Area */}
                    <div className="flex-1 overflow-y-auto no-scrollbar scroll-smooth">
                        {search ? (
                            searchResults.map(user => (
                                <div key={user._id} onClick={() => addNewChatToSidebar(user._id)} className="px-4 py-3 flex items-center gap-4 hover:bg-[#202c33] cursor-pointer text-white border-b border-gray-900">
                                    <img src={user.pic} className="w-8 h-8 rounded-full border border-gray-700" alt="p" />
                                    <div className="flex flex-col"><span className="text-sm font-medium">{user.name}</span><span className="text-[10px] text-gray-500">Click to add to Sidebar</span></div>
                                </div>
                            ))
                        ) : (
                            chats.map(chat => {
                                const otherUser = chat.isGroupChat ? null : chat.users?.find(u => u && u._id !== currentUser?._id);
                                return (
                                    <div key={chat._id} onClick={() => { onSelectChat(chat); if (window.innerWidth < 768) setIsSidebarOpen(false); }} className={`px-4 py-3 flex items-center gap-3 hover:bg-[#202c33] cursor-pointer border-b border-gray-900 group relative ${selectedChat?._id === chat._id ? "bg-[#2a3942]" : ""}`}>
                                        <img src={chat.isGroupChat ? chat.groupPic : otherUser?.pic} className="w-12 h-12 rounded-full object-cover border border-gray-800 shadow-sm" />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center">
                                                <h3 className="text-gray-100 font-medium truncate text-sm">{chat.isGroupChat ? chat.chatName : otherUser?.name}</h3>
                                                <span className="text-[10px] text-gray-500">{chat.latestMessage ? new Date(chat.latestMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}</span>
                                            </div>
                                            <p className="text-xs text-gray-400 truncate italic">{getDisplayMessage(chat)}</p>
                                        </div>
                                        {!chat.isGroupChat && (
                                            <FaTrashAlt onClick={(e) => handleDeleteSidebarChat(e, chat._id)} className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-500 transition-all text-[12px] absolute bottom-4 right-4" />
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Group Panel */}
                    <div className={`absolute inset-0 bg-[#111b21] z-[110] transition-transform duration-300 ${showGroupPanel ? "translate-x-0" : "-translate-x-full"}`}>
                        <div className="h-28 bg-[#202c33] flex items-end p-5 gap-5 shadow-lg">
                            <FaArrowLeft className="text-gray-200 cursor-pointer mb-1 hover:text-white transition-colors" onClick={() => setShowGroupPanel(false)} />
                            <h2 className="text-gray-200 text-lg font-medium">Add Members</h2>
                        </div>
                        <div className="p-4 flex flex-col h-full overflow-hidden">
                            <input type="text" placeholder="Group Name" className="bg-transparent border-b border-[#00a884] outline-none text-white p-2 mb-4 focus:border-white transition-colors" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
                            <div className="flex flex-wrap gap-2 mb-4 max-h-20 overflow-y-auto no-scrollbar">
                                {selectedUsers.map(u => (
                                    <div key={u._id} className="bg-[#00a884] text-black px-3 py-1 rounded-full text-[10px] flex items-center gap-2 font-bold animate-in zoom-in">
                                        {u.name} <FaTimes className="cursor-pointer" onClick={() => handleSelectUserForGroup(u)} />
                                    </div>
                                ))}
                            </div>
                            <div className="bg-[#202c33] flex items-center px-4 py-2 rounded-lg mb-4 text-sm focus-within:bg-[#2a3942]">
                                <FaSearch className="text-gray-400 mr-3" />
                                <input type="text" placeholder="Search members..." className="bg-transparent outline-none w-full text-white" value={groupSearch} onChange={(e) => handleGroupSearch(e.target.value)} />
                            </div>
                            <div className="flex-1 overflow-y-auto no-scrollbar border-t border-gray-800 pt-2 pb-20">
                                {groupSearchResults.map(u => (
                                    <div key={u._id} onClick={() => handleSelectUserForGroup(u)} className="flex items-center gap-3 p-3 hover:bg-[#202c33] cursor-pointer text-white border-b border-gray-900 transition-colors">
                                        <img src={u.pic} className="w-8 h-8 rounded-full border border-gray-700" /><span className="text-sm">{u.name}</span>
                                        <div className={`ml-auto w-4 h-4 rounded-full border flex items-center justify-center transition-all ${selectedUsers.find(s => s._id === u._id) ? "bg-[#00a884] border-[#00a884]" : "border-gray-600"}`}>
                                            {selectedUsers.find(s => s._id === u._id) && <FaCheck className="text-black text-[8px]" />}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button onClick={handleCreateGroup} className="absolute bottom-8 right-8 w-12 h-12 rounded-full bg-[#00a884] flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all">
                                <FaCheck className="text-[#111b21] text-lg" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Sidebar;