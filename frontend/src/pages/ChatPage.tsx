import React, { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { db, isFirebaseConfigured } from "@/firebaseConfig";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { Search, Menu, Send, CheckCheck, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSEO } from "@/hooks/useSEO";

interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp?: Timestamp | { seconds?: number } | string | null;
}

interface ChatThread {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  unread: number;
  avatarUrl: string;
}

const formatMessageTime = (ts: Message["timestamp"]): string => {
  if (!ts) return "Sending...";
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  if (typeof ts === "object" && typeof ts.seconds === "number") {
    return new Date(ts.seconds * 1000).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (typeof ts === "string") {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
  }
  return "";
};

const ChatPage: React.FC = () => {
  useSEO({
    title: "Messages",
    description: "Chat directly with trek organizers and local guides on Adventurer.",
  });

  const { chatId } = useParams<{ chatId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortFilter, setSortFilter] = useState<"latest" | "unread">("latest");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Default closed on narrow mobile viewports when a chat is selected
  const [isChatListOpen, setIsChatListOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 || !chatId : true
  );
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);

  const currentUserId = user?.id || user?.uid || "";

  const activeChat = chatThreads.find((c) => c.id === chatId) || null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Listen to messages for the active chat
  useEffect(() => {
    if (!chatId || !currentUserId || !isFirebaseConfigured) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("timestamp", "asc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setChatError("");
        const newMessages = snapshot.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Message)
        );
        setMessages(newMessages);
      },
      (err) => {
        console.error("Chat messages listener error:", err);
        setChatError("Unable to load messages. Check your connection or permissions.");
      }
    );

    return () => unsubscribe();
  }, [chatId, currentUserId]);

  // Listen ONLY to chats where the authenticated user is a participant
  useEffect(() => {
    if (!currentUserId || !isFirebaseConfigured) return;

    const q = query(
      collection(db, "chats"),
      where("participants", "array-contains", currentUserId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const realChats: ChatThread[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.trekTitle || data.name || `Trip Chat ${d.id.slice(0, 6)}`,
            lastMessage: data.lastMessage || "Conversation started",
            time: formatMessageTime(data.updatedAt || data.createdAt) || "Recent",
            unread: Number(data.unread) || 0,
            avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
              data.trekTitle || d.id
            )}`,
          };
        });
        setChatThreads(realChats);
      },
      (err) => {
        console.error("Chat list listener error:", err);
        setChatError("Unable to load chat conversations.");
      }
    );

    return () => unsubscribe();
  }, [currentUserId]);

  const filteredThreads = useMemo(() => {
    let list = chatThreads;
    if (searchQuery.trim()) {
      const qLower = searchQuery.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(qLower) ||
          c.lastMessage.toLowerCase().includes(qLower)
      );
    }
    if (sortFilter === "unread") {
      list = list.filter((c) => c.unread > 0);
    }
    return list;
  }, [chatThreads, searchQuery, sortFilter]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const msgText = inputText.trim();
    if (!msgText || !chatId || !currentUserId || sending) return;

    if (!isFirebaseConfigured) {
      toast.error("Real-time chat is not configured in this environment.");
      return;
    }

    setSending(true);
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: currentUserId,
        text: msgText,
        timestamp: serverTimestamp(),
      });
      await updateDoc(doc(db, "chats", chatId), {
        lastMessage: msgText,
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Parent doc update is best-effort
      });
      setInputText("");
    } catch (err) {
      console.error("Failed to send message:", err);
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const isMine = (senderId: string) => senderId === currentUserId;

  return (
    <div className="flex h-full min-h-screen w-full bg-white dark:bg-[#0c130e] overflow-hidden font-sans relative">
      {/* Chat List Sidebar */}
      <AnimatePresence initial={false}>
        {isChatListOpen && (
          <motion.div
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            className="absolute md:relative inset-y-0 left-0 w-full max-w-[320px] h-full border-r border-gray-200 dark:border-zinc-800 flex flex-col bg-white dark:bg-[#111c14] overflow-hidden shrink-0 shadow-lg md:shadow-none z-20"
          >
            {/* Search Header */}
            <div className="p-4 pt-16 md:pt-4 pb-2">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search conversations"
                  placeholder="Search conversations..."
                  className="w-full bg-gray-100 dark:bg-zinc-800 text-gray-800 dark:text-zinc-100 rounded-full py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            {/* Filter Header */}
            <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100 dark:border-zinc-800">
              <select
                value={sortFilter}
                onChange={(e) => setSortFilter(e.target.value as "latest" | "unread")}
                aria-label="Filter conversations"
                className="bg-transparent text-sm font-semibold text-gray-700 dark:text-zinc-300 focus:outline-none cursor-pointer"
              >
                <option value="latest">Latest First</option>
                <option value="unread">Unread</option>
              </select>
              <span className="text-xs text-gray-400">{filteredThreads.length} chats</span>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {!isFirebaseConfigured && (
                <div className="m-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-200">
                  Real-time chat requires <code>VITE_FIREBASE_API_KEY</code> and{" "}
                  <code>VITE_FIREBASE_APP_ID</code> in <code>frontend/.env</code>.
                </div>
              )}

              {filteredThreads.length === 0 ? (
                <div className="p-6 text-center text-sm text-gray-500 dark:text-zinc-400">
                  No conversations yet. Start a chat from any trek in{" "}
                  <button
                    type="button"
                    onClick={() => navigate("/treks")}
                    className="text-emerald-700 dark:text-emerald-400 font-semibold underline"
                  >
                    Book Trips
                  </button>
                  .
                </div>
              ) : (
                filteredThreads.map((chat) => {
                  const isActive = chat.id === chatId;
                  return (
                    <button
                      type="button"
                      key={chat.id}
                      onClick={() => {
                        navigate(`/chat/${chat.id}`);
                        if (window.innerWidth < 768) setIsChatListOpen(false);
                      }}
                      className={`w-full text-left relative flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-colors ${
                        isActive ? "bg-emerald-50/70 dark:bg-emerald-950/30" : ""
                      }`}
                    >
                      {isActive && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-600" />
                      )}
                      <img
                        src={chat.avatarUrl}
                        alt={chat.name}
                        className="w-11 h-11 rounded-full object-cover border border-gray-200 dark:border-zinc-700 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-0.5">
                          <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100 truncate">
                            {chat.name}
                          </h3>
                          <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                            {chat.time}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">
                          {chat.lastMessage}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-[#0c130e] relative min-w-0">
        {/* Chat Header */}
        <div className="h-16 md:h-20 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between px-4 md:px-6 pl-16 md:pl-6 bg-white dark:bg-[#111c14] z-10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsChatListOpen((prev) => !prev)}
              aria-label="Toggle conversations list"
              className="p-2 text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeChat ? (
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={activeChat.avatarUrl}
                  alt={activeChat.name}
                  className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-zinc-700 shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-base md:text-lg font-bold text-gray-900 dark:text-white truncate">
                    {activeChat.name}
                  </h1>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    Trip Inquiry
                  </p>
                </div>
              </div>
            ) : (
              <h1 className="text-base md:text-lg font-bold text-gray-900 dark:text-white">
                {chatId ? `Chat #${chatId.slice(0, 8)}` : "Messages"}
              </h1>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-gray-50/40 dark:bg-[#0c130e]">
          {chatError && (
            <div role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3 text-sm text-red-700 dark:text-red-300">
              {chatError}
            </div>
          )}

          {!chatId ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-3 text-center">
              <MessageSquare className="w-12 h-12 opacity-40" />
              <p className="font-medium">Select a conversation or inquire on a trek to start chatting.</p>
            </div>
          ) : (
            <>
              <AnimatePresence initial={false}>
                {messages.map((m) => {
                  const mine = isMine(m.senderId);
                  return (
                    <motion.div
                      key={m.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div className="flex flex-col gap-1 max-w-[75%]">
                        <div
                          className={`px-4 py-2.5 shadow-sm ${
                            mine
                              ? "bg-[#012c18] text-white rounded-2xl rounded-br-none"
                              : "bg-white dark:bg-zinc-800 text-gray-800 dark:text-zinc-100 border border-gray-100 dark:border-zinc-700 rounded-2xl rounded-bl-none"
                          }`}
                        >
                          <p className="text-sm md:text-[15px] leading-relaxed break-words">{m.text}</p>
                        </div>
                        <div
                          className={`flex items-center gap-1 text-[11px] text-gray-400 ${
                            mine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <span>{formatMessageTime(m.timestamp)}</span>
                          {mine && <CheckCheck className="w-3 h-3 text-emerald-500" />}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <p className="text-center font-medium bg-white dark:bg-zinc-900 px-6 py-3 rounded-full shadow-sm border border-gray-100 dark:border-zinc-800">
                    No messages yet. Say hello!
                  </p>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        {chatId && (
          <div className="p-4 bg-white dark:bg-[#111c14] border-t border-gray-100 dark:border-zinc-800 shrink-0">
            <form
              onSubmit={sendMessage}
              className="flex items-center gap-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-full px-4 py-1.5"
            >
              <input
                type="text"
                aria-label="Message input"
                className="flex-grow bg-transparent border-none text-gray-800 dark:text-zinc-100 placeholder:text-gray-400 px-2 py-2.5 outline-none text-sm"
                placeholder="Type a message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={sending}
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!inputText.trim() || sending}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-[#012c18] text-white transition disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#024d2b] flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatPage;
