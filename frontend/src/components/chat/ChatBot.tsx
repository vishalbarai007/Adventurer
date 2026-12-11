import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import ReactMarkdown from "react-markdown";
import httpClient from "@/services/httpClient";
import { useSEO } from "@/hooks/useSEO";

interface ChatMessage {
  id: string;
  text: string;
  sender: "user" | "bot";
}

const ChatBot = () => {
  useSEO({
    title: "Ask Trekky AI Assistant",
    description: "Plan treks, packing lists, and routes with Trekky, Adventurer's AI concierge.",
  });

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      text: "Hey adventurer! I'm **Trekky**, your trail concierge. Ask me about upcoming treks, packing checklists, or seasonal destinations!",
      sender: "bot",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      text: trimmed,
      sender: "user",
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await httpClient.post<{ response?: string }>("/chatbot", {
        message: trimmed,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          text: res.data?.response || "Sorry, I couldn't generate a response. Please try again.",
          sender: "bot",
        },
      ]);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      const errMsg =
        axiosErr.response?.data?.error || "Error contacting Trekky AI. Please try again shortly.";
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          text: errMsg,
          sender: "bot",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-full min-h-screen bg-white dark:bg-[#0c130e] flex flex-col">
      <div className="bg-brand-green text-white p-4 pt-14 md:pt-4 text-center font-semibold">
        Trekky — AI Trail Concierge
      </div>

      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-100 dark:bg-[#111c14]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-xl max-w-[80%] text-sm leading-relaxed ${
              msg.sender === "user"
                ? "bg-[#012c18] text-white ml-auto"
                : "bg-white dark:bg-zinc-900 text-gray-800 dark:text-zinc-100 border border-gray-200 dark:border-zinc-800"
            }`}
          >
            {msg.sender === "bot" ? <ReactMarkdown>{msg.text}</ReactMarkdown> : msg.text}
          </div>
        ))}
        {loading && (
          <div className="p-3 rounded-xl max-w-[60%] bg-white dark:bg-zinc-900 text-gray-500 dark:text-zinc-400 text-sm italic border border-gray-200 dark:border-zinc-800">
            Trekky is thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="p-3 flex items-center gap-2 border-t border-gray-200 dark:border-zinc-800 bg-brand-green"
      >
        <input
          type="text"
          aria-label="Ask Trekky a question"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 p-2.5 rounded-lg border border-gray-300 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 text-sm"
          placeholder="Ask about treks, gear, or best seasons..."
          disabled={loading}
        />
        <button
          type="submit"
          aria-label="Send message"
          className="p-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 disabled:opacity-50 transition"
          disabled={loading || !input.trim()}
        >
          <Send size={20} />
        </button>
      </form>
      <p className="text-center text-xs text-gray-500 dark:text-zinc-400 py-1.5">
        Trekky AI recommendations are advisory — always verify local trail conditions.
      </p>
    </div>
  );
};

export default ChatBot;
