import { useState, useRef, useEffect } from "react";
import { Send, Users, ArrowLeft, ShieldCheck } from "lucide-react";
import { Link, useLoaderData } from "react-router";
import { io } from "socket.io-client";
import { cn } from "~/lib/utils";
import { useAppContext } from "~/lib/AppContext";
import type { ChatMessage } from "~/lib/group-chat.server";

export async function clientLoader() {
  const res = await fetch("/api/group-chat");
  if (res.status === 401) {
    window.location.href = "/login?expired=1";
    return { messages: [] };
  }
  return res.json();
}

export default function GroupChat() {
  const { messages: initialMessages } = useLoaderData() as { messages: ChatMessage[] };
  const { theme, language } = useAppContext();
  const isDark = theme === "dark";
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages || []);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  // Initialize Socket.io
  useEffect(() => {
    console.log("Initializing socket connection...");
    const socket = io({
      transports: ["websocket", "polling"], // Prefer websocket
    });

    socket.on("connect", () => {
      console.log("Socket connected! ID:", socket.id);
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err);
    });

    socket.on("new-message", (data: ChatMessage) => {
      console.log("Received new message via socket:", data);
      setMessages((prev) => {
        if (prev.find((m) => m.id === data.id)) return prev;
        return [...prev, data];
      });
    });

    return () => {
      console.log("Disconnecting socket...");
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isSending) return;

    setIsSending(true);
    const content = input.trim();
    setInput("");

    try {
      const res = await fetch("/api/group-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (res.status === 401) {
        window.location.href = "/login?expired=1";
        return;
      }

      const data = await res.json();
      if (data.message) {
        setMessages((prev) => {
          if (prev.find((m) => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setIsSending(false);
    }
  };

  const labels = {
    vi: {
      title: "Nhóm thảo luận",
      online: "Đang hoạt động",
      placeholder: "Nhập tin nhắn...",
      anonymous: "Người dùng",
    },
    en: {
      title: "Group Discussion",
      online: "Live now",
      placeholder: "Type a message...",
      anonymous: "User",
    }
  }[language === "vi" ? "vi" : "en"];

  return (
    <div className={cn("h-full w-full flex flex-col relative transition-colors", isDark ? "bg-slate-900" : "bg-slate-50")}>
      <header className={cn("px-5 py-4 flex items-center shrink-0 z-10 sticky top-0 transition-colors", isDark ? "bg-slate-900/80 border-b border-slate-700 backdrop-blur-md" : "bg-white/80 border-b border-slate-100 backdrop-blur-md")}>
        <Link to="/" className={cn("h-10 w-10 flex items-center justify-center rounded-full mr-3 transition-colors", isDark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className={cn("text-xl font-bold", isDark ? "text-white" : "text-slate-900")}>{labels.title}</h1>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <p className={cn("text-xs font-medium", isDark ? "text-emerald-400" : "text-emerald-600")}>{labels.online}</p>
          </div>
        </div>
        <div className={cn("h-10 w-10 flex items-center justify-center rounded-full", isDark ? "bg-blue-900/30 text-blue-400" : "bg-blue-50 text-blue-600")}>
          <Users className="h-6 w-6" />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2 opacity-60">
            <Users className="h-12 w-12 stroke-[1.5]" />
            <p className="text-sm font-medium">Chưa có tin nhắn nào. Hãy bắt đầu cuộc trò chuyện!</p>
          </div>
        )}
        
        {messages.map((msg, index) => {
          const isFirstInGroup = index === 0 || messages[index - 1].userId !== msg.userId;
          
          return (
            <div key={msg.id} className={cn("flex flex-col space-y-1 animate-in fade-in slide-in-from-bottom-2 duration-300")}>
              {isFirstInGroup && (
                <span className={cn("text-[11px] font-bold uppercase tracking-wider mb-1 px-1", isDark ? "text-slate-500" : "text-slate-400")}>
                  {msg.userName}
                </span>
              )}
              <div className="flex items-start gap-3">
                <div className={cn(
                  "px-4 py-2.5 rounded-[18px] shadow-sm text-[15px] leading-relaxed max-w-[85%]",
                  isDark 
                    ? "bg-slate-800 text-slate-200 border border-slate-700" 
                    : "bg-white text-slate-700 border border-slate-100"
                )}>
                  {msg.content}
                </div>
                <span className={cn("text-[10px] mt-auto mb-1", isDark ? "text-slate-600" : "text-slate-400")}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={endOfMessagesRef} />
      </div>

      <div className={cn("p-4 shrink-0 sticky bottom-0 z-10 w-full transition-colors", isDark ? "bg-slate-900/95 border-t border-slate-700" : "bg-white/95 border-t border-slate-100")}>
        <div className="flex items-center gap-2 relative max-w-4xl mx-auto">
          <input 
            type="text" 
            placeholder={labels.placeholder} 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className={cn("flex-1 h-12 pl-5 pr-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all shadow-sm", isDark ? "bg-slate-800 border border-slate-700 text-white" : "bg-slate-50 border border-slate-200 text-slate-900")}
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isSending}
            className={cn(
              "absolute right-1.5 h-9 w-9 flex items-center justify-center rounded-xl transition-all",
              input.trim() 
                ? "bg-emerald-600 text-white shadow-md hover:scale-105 active:scale-95" 
                : (isDark ? "bg-slate-700 text-slate-500" : "bg-slate-200 text-slate-400")
            )}
          >
            <Send className="h-4 w-4 ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
