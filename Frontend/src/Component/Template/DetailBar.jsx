import React, { useState, useEffect } from "react";
import { FaTimes, FaCamera, FaUserPlus, FaSignOutAlt, FaUserShield, FaUserMinus, FaCheck, FaEdit, FaSearch, FaEye, FaTrash } from "react-icons/fa";
import API from "../Utils/API";
import { toast } from "react-hot-toast";
import io from "socket.io-client";
import Swal from "sweetalert2";

const ENDPOINT = import.meta.env.VITE_BACKEND_SOCKET_URL;
let socket;

const DetailBar = ({ chat, onClose }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(chat.chatName || "");
  const [newBio, setNewBio] = useState(chat.groupBio || "Available");
  const [groupMembers, setGroupMembers] = useState(chat.users || []);
  const [commonGroups, setCommonGroups] = useState([]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [viewFullPic, setViewFullPic] = useState(false);

  const showConfirm = async (title, text, confirmButtonText) => {
    return await Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#00a884',
      cancelButtonColor: '#d33',
      confirmButtonText,
      background: '#202c33',
      color: '#fff',
    });
  };

  useEffect(() => {
    socket = io(ENDPOINT);
    socket.emit("join chat", chat._id);

    socket.on("group updated", (updatedChat) => {
      if (updatedChat._id === chat._id) {
        const sorted = [...updatedChat.users].sort((a, b) => {
          const adminId = updatedChat.groupAdmin?._id || updatedChat.groupAdmin;
          return a._id === adminId ? -1 : b._id === adminId ? 1 : 0;
        });
        setGroupMembers(sorted);
      }
    });

    const fetchData = async () => {
      try {
        const { data: userData } = await API.get("/user/profile");
        const me = userData.user;
        setCurrentUser(me);

        if (chat.isGroupChat) {
          const sortedMembers = [...chat.users].sort((a, b) => {
            const adminId = chat.groupAdmin?._id || chat.groupAdmin;
            return a._id === adminId ? -1 : b._id === adminId ? 1 : 0;
          });
          setGroupMembers(sortedMembers);
        } else {
          const { data: allChats } = await API.get("/chat");
          const otherUser = chat.users.find(u => u._id !== me._id);
          setCommonGroups(allChats.filter(c => c.isGroupChat && c.users.some(u => u._id === otherUser._id)));
        }
      } catch (err) { console.error(err); }
    };
    fetchData();

    return () => {
      socket.off("group updated");
      socket.disconnect();
    };
  }, [chat]);

  const isAdmin = chat.isGroupChat && (chat.groupAdmin?._id === currentUser?._id || chat.groupAdmin === currentUser?._id);

  const handleSearchUsers = async (query) => {
    setUserSearch(query);
    if (!query) { setSearchResults([]); return; }
    try {
      const { data } = await API.get(`/user/all?search=${query}`);
      const filtered = data.users.filter(u => !groupMembers.some(m => m._id === u._id));
      setSearchResults(filtered);
    } catch (err) { console.error("Search failed", err); }
  };

  const onAddMember = async (userId) => {
    try {
      const { data } = await API.put("/chat/add/member", { chatId: chat._id, userId });
      socket.emit("update group", data);
      setGroupMembers(data.users);
      toast.success("Member added!");
      setShowAddModal(false);
      setUserSearch("");
      setSearchResults([]);
    } catch (err) { toast.error("Failed to add member"); }
  };

  const handleUpdateGroup = async () => {
    try {
      const { data } = await API.put(`/chat/update/group`, { chatId: chat._id, chatName: newName, groupBio: newBio });
      socket.emit("update group", data);
      toast.success("Updated!");
      setIsEditing(false);
    } catch (err) { toast.error("Update failed"); }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("chatId", chat._id);
    formData.append("Group Profile Images", file);
    try {
      toast.loading("Uploading...", { id: "upload" });
      const { data } = await API.put(`/chat/update/group`, formData);
      socket.emit("update group", data);
      toast.success("Pic Updated!", { id: "upload" });
      window.location.reload();
    } catch (err) { toast.error("Upload failed", { id: "upload" }); }
  };

  const handleExitGroup = async () => {
    const result = await showConfirm("Exit Group?", "Are you sure you want to leave this group?", "Yes, Exit");
    if (result.isConfirmed) {
      try {
        const { data } = await API.put(`/chat/remove/member`, { chatId: chat._id, userId: currentUser._id });
        socket.emit("update group", data);
        onClose();
        window.location.reload();
      } catch (err) { toast.error("Failed to exit"); }
    }
  };

  const handleDeleteGroup = async () => {
    const result = await showConfirm(
      "Delete Group?", 
      "This will permanently delete the group and all its messages. This action cannot be undone!", 
      "Yes, Delete Everything"
    );

    if (result.isConfirmed) {
      try {
        toast.loading("Deleting group...", { id: "deleteGrp" });
        await API.delete(`/message/group/delete`, { data: { chatId: chat._id } });
        toast.success("Group Deleted Permanently", { id: "deleteGrp" });
        onClose();
        window.location.reload();
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to delete group", { id: "deleteGrp" });
      }
    }
  };

  const handleRemoveMember = async (userId) => {
    const result = await showConfirm("Remove Member?", "This user will be removed from the group.", "Yes, Remove");
    if (result.isConfirmed) {
      try {
        const { data } = await API.put(`/chat/remove/member`, { chatId: chat._id, userId });
        socket.emit("update group", data);
        setGroupMembers(data.users);
        toast.success("Removed");
      } catch (err) { toast.error("Action failed"); }
    }
  };

  const profilePic = chat.isGroupChat ? chat.groupPic : chat.users.find(u => u._id !== currentUser?._id)?.pic;

  return (
    <div className="flex flex-col h-full w-full bg-[#0b141a] border-l border-gray-800 relative overflow-hidden">

      {viewFullPic && (
        <div className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in duration-200">
          <FaTimes className="absolute top-8 right-8 text-white text-3xl cursor-pointer hover:text-red-500" onClick={() => setViewFullPic(false)} />
          <img src={profilePic} className="max-h-[80vh] max-w-full object-contain rounded-lg shadow-2xl border-2 border-gray-800" alt="full" />
        </div>
      )}

      {showAddModal && (
        <div className="absolute inset-0 z-[150] bg-[#111b21] flex flex-col animate-in slide-in-from-bottom duration-300">
          <div className="h-16 bg-[#202c33] flex items-center px-4 gap-5 shrink-0 shadow-md">
            <FaTimes className="text-gray-400 cursor-pointer text-xl" onClick={() => { setShowAddModal(false); setSearchResults([]); setUserSearch(""); }} />
            <span className="text-white font-medium">Add Participant</span>
          </div>
          <div className="p-4 bg-[#111b21]">
            <div className="bg-[#2a3942] flex items-center px-4 py-2 rounded-lg border border-gray-700">
              <FaSearch className="text-gray-400 mr-3" />
              <input type="text" placeholder="Search..." className="bg-transparent outline-none w-full text-white text-sm" value={userSearch} onChange={(e) => handleSearchUsers(e.target.value)} />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-2">
            {searchResults.map(u => (
              <div key={u._id} onClick={() => onAddMember(u._id)} className="flex items-center gap-4 px-4 py-3 hover:bg-[#202c33] cursor-pointer border-b border-gray-800/50">
                <img src={u.pic} className="w-10 h-10 rounded-full border border-gray-700" alt="u" />
                <div className="flex flex-col">
                  <span className="text-white text-sm font-medium">{u.name}</span>
                  <span className="text-xs text-gray-500">{u.email}</span>
                </div>
                <FaUserPlus className="ml-auto text-[#00a884]" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="h-16 bg-[#202c33] flex items-center px-4 gap-5 shrink-0 border-b border-gray-800">
        <FaTimes className="text-gray-400 cursor-pointer text-xl hover:text-white transition" onClick={onClose} />
        <span className="text-white font-medium">{chat.isGroupChat ? "Group Info" : "User Info"}</span>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar scroll-smooth">
        <div className="flex flex-col items-center p-8 bg-[#111b21] mb-2 shadow-sm">
          <div className="relative group">
            <img src={profilePic} className="w-48 h-48 rounded-full object-cover border-4 border-[#202c33]" alt="P" />
            {/* 🚨 Changed: lg variant added for hover logic on web */}
            <div onClick={() => setViewFullPic(true)} className="absolute inset-0 bg-black/20 rounded-full flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer transition-all">
              <FaEye className="text-white text-3xl" />
            </div>
            {isAdmin && (
              <label className="absolute bottom-2 right-2 bg-[#00a884] p-3 rounded-full cursor-pointer hover:scale-110 transition shadow-xl z-50">
                <FaCamera className="text-[#111b21]" />
                <input type="file" hidden accept="image/*" onChange={handleImageUpload} />
              </label>
            )}
          </div>

          <div className="mt-6 text-center w-full">
            {!isEditing ? (
              <div className="flex items-center justify-center gap-3">
                <h2 className="text-2xl text-gray-100 font-light truncate max-w-[280px]">
                  {chat.isGroupChat ? newName : chat.users.find(u => u._id !== currentUser?._id)?.name}
                </h2>
                {isAdmin && <FaEdit className="text-gray-500 cursor-pointer hover:text-[#00a884] transition" onClick={() => setIsEditing(true)} />}
              </div>
            ) : (
              <div className="flex flex-col gap-3 px-6">
                <input autoFocus className="bg-[#2a3942] text-white p-2 rounded outline-none border-b-2 border-[#00a884] text-center font-medium" value={newName} onChange={(e) => setNewName(e.target.value)} />
              </div>
            )}
          </div>
        </div>

        <div className="p-6 bg-[#111b21] mb-2 border-y border-gray-800">
          <label className="text-[#00a884] text-sm font-semibold uppercase tracking-wider mb-2 block">About</label>
          {isEditing && chat.isGroupChat ? (
            <div className="flex flex-col gap-4">
              <textarea className="w-full bg-[#2a3942] text-gray-200 p-3 rounded outline-none border-b border-[#00a884] resize-none text-sm" value={newBio} onChange={(e) => setNewBio(e.target.value)} rows="3" />
              <div className="flex gap-2 justify-end">
                <button onClick={handleUpdateGroup} className="bg-[#00a884] px-5 py-1.5 rounded text-black font-bold text-sm flex items-center gap-1 hover:bg-[#06cf9c] transition">Save</button>
                <button onClick={() => setIsEditing(false)} className="bg-gray-700 px-5 py-1.5 rounded text-white text-sm transition">Cancel</button>
              </div>
            </div>
          ) : (
            <p className="text-gray-300 text-sm leading-relaxed">
              {chat.isGroupChat ? newBio : (chat.users.find(u => u._id !== currentUser?._id)?.bio || "Hey there! I am using ChatApp.")}
            </p>
          )}
        </div>

        <div className="bg-[#111b21] min-h-[300px]">
          <div className="p-4 border-b border-gray-800 flex justify-between items-center sticky top-0 bg-[#111b21] z-10 shadow-sm">
            <span className="text-gray-400 text-xs uppercase font-bold tracking-widest">
              {chat.isGroupChat ? `${groupMembers.length} Participants` : "Common Groups"}
            </span>
            {isAdmin && <FaUserPlus className="text-[#00a884] cursor-pointer hover:scale-125 transition text-lg" onClick={() => setShowAddModal(true)} />}
          </div>

          <div className="flex flex-col divide-y divide-gray-800/40">
            {chat.isGroupChat ? groupMembers.map((member) => (
              <div key={member._id} className="px-4 py-3 flex items-center gap-4 hover:bg-[#202c33] transition group animate-in fade-in slide-in-from-top duration-300">
                <img src={member.pic} className="w-11 h-11 rounded-full object-cover shrink-0 border border-gray-700" alt="m" />
                <div className="flex-1 min-w-0">
                  <h4 className="text-gray-100 text-sm font-medium">{member._id === currentUser?._id ? "You" : member.name}</h4>
                  <p className="text-[11px] text-gray-500 truncate italic">{member.bio || "Available"}</p>
                </div>
                {(chat.groupAdmin?._id || chat.groupAdmin) === member._id ?
                  <span className="text-[8px] border border-[#00a884] text-[#00a884] px-2 py-0.5 rounded font-black uppercase tracking-tighter">Admin</span>
                  : isAdmin && (
                    /* 🚨 Changed: lg variant added for hover logic on web */
                    <FaUserMinus className="text-gray-500 hover:text-red-500 cursor-pointer opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all transform hover:scale-110" onClick={() => handleRemoveMember(member._id)} />
                  )
                }
              </div>
            )) : commonGroups.map(g => (
              <div key={g._id} className="px-4 py-3 flex items-center gap-4 hover:bg-[#202c33] transition cursor-pointer border-b border-gray-800/20">
                <img src={g.groupPic} className="w-10 h-10 rounded-full object-cover shrink-0" alt="g" />
                <div className="flex flex-col">
                  <h4 className="text-gray-100 text-sm font-medium">{g.chatName}</h4>
                  <span className="text-[10px] text-gray-500">{g.users.length} members</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {chat.isGroupChat && (
          <div className="p-8 bg-[#0b141a] flex flex-col gap-4">
            {isAdmin && (
              <button onClick={handleDeleteGroup} className="w-full flex items-center justify-center gap-3 text-red-500 hover:bg-red-500 hover:text-white py-3 rounded-lg border border-red-500/20 transition-all font-bold bg-red-500/5 group">
                <FaTrash className="group-hover:scale-110 transition-transform" /> Delete Group Permanently
              </button>
            )}

            <button onClick={handleExitGroup} className="w-full flex items-center justify-center gap-3 text-red-500 hover:bg-red-500 hover:text-white py-3 rounded-lg border border-red-500/20 transition-all font-bold bg-red-500/5 group">
              <FaSignOutAlt className="group-hover:translate-x-1 transition-transform" /> Exit Group
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DetailBar;