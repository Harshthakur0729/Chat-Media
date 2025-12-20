import React, { useState, useEffect } from "react";
import Sidebar from "../Template/SideBar";
import ChatArea from "../Template/ChatArea";
import DetailBar from "../Template/DetailBar";

const Chat = () => {
  const [selectedChat, setSelectedChat] = useState(null);
  const [view, setView] = useState("sidebar"); 
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showDetail, setShowDetail] = useState(false);

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
    setShowDetail(false);
    if (window.innerWidth < 768) {
      setView("chat");
    }
  };

  const handleCloseChat = () => {
    setSelectedChat(null);
    setShowDetail(false);
    setView("sidebar");
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        if (view === "sidebar") setView("chat");
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [view]);

  return (
    <div className="flex h-screen w-full bg-[#111b21] text-gray-100 overflow-hidden font-sans relative">

      {/* 1. SIDEBAR: Close hone par sirf 60px ki strip bachegi */}
      <div
        className={`
          ${view === "sidebar" ? "flex" : "hidden"} 
          md:flex 
          ${isSidebarOpen ? "w-full md:w-[350px] lg:w-[400px]" : "w-[60px]"} 
          border-r border-gray-800 transition-all duration-300 ease-in-out z-20
        `}
      >
        <Sidebar
          selectedChat={selectedChat}
          onSelectChat={handleSelectChat}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
        />
      </div>

      {/* 2. CHATAREA */}
      <div
        className={`
          ${view === "chat" ? "flex" : "hidden"} 
          md:flex flex-1 flex-col bg-[#0b141a] transition-all duration-300 z-10
        `}
      >
        {selectedChat ? (
          <ChatArea
            key={selectedChat._id}
            chat={selectedChat}
            onBack={handleCloseChat}
            onOpenDetail={() => {
              setShowDetail(true);
              if (window.innerWidth < 1024) setView("detail");
            }}
          />
        ) : (
          <div className="hidden md:flex flex-col items-center justify-center w-full h-full text-gray-600 bg-[#222e35] bg-opacity-20">
             <div className="text-center">
              <h2 className="text-xl font-light text-gray-300">Select a chat to start messaging</h2>
              <p className="text-sm mt-2 text-gray-500">End-to-end encrypted</p>
            </div>
          </div>
        )}
      </div>

      {/* 3. DETAILBAR */}
      {showDetail && selectedChat && (
        <div
          className={`
            ${view === "detail" ? "flex" : "hidden"} 
            lg:flex 
            lg:w-[350px] border-l border-gray-800 bg-[#111b21] transition-all duration-300
            ${view === "detail" ? "w-full absolute inset-0 z-30" : "relative"}
          `}
        >
          <DetailBar
            chat={selectedChat}
            onClose={() => {
              setShowDetail(false);
              setView("chat");
            }}
          />
        </div>
      )}
    </div>
  );
};

export default Chat;