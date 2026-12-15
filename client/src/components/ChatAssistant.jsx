
import { useEffect, useState } from "react";
import {
  Heart,
  Send,
  ArrowLeft,
  Sparkles,
  LoaderCircle,
  Plus,
  Menu,
  X,
  MessageCircle,
  Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const CONVERSATION_API = "http://localhost:5000/api/conversations";
const AI_API = "http://127.0.0.1:8000/api/chat";

const welcomeMessage = {
  role: "assistant",
  text: "Hello! ❤️ Welcome to Femmely. You can share your health concerns with me. Aap Hindi, English ya Hinglish mein baat kar sakti hain.",
};

function ChatAssistant({ onBack, conversationId: initialConversationId = null }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [activeConversationId, setActiveConversationId] =
    useState(initialConversationId);

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [showSidebar, setShowSidebar] = useState(false);

  const getToken = () => localStorage.getItem("femmelyToken");

  // Fetch all previous conversations
  const fetchConversations = async () => {
    try {
      const token = getToken();

      const response = await fetch(CONVERSATION_API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load chats");
      }

      setConversations(data.conversations || []);
    } catch (error) {
      console.error("Chat list error:", error);
    }
  };

  // Load conversation list when component opens
  useEffect(() => {
    fetchConversations();
  }, []);

  // Load selected conversation messages
  useEffect(() => {
    let cancelled = false;

    const loadConversation = async () => {
      if (!activeConversationId) {
        setMessages([welcomeMessage]);
        setHistoryLoading(false);
        return;
      }

      try {
        setHistoryLoading(true);

        const token = getToken();

        const response = await fetch(
          `${CONVERSATION_API}/${activeConversationId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load conversation");
        }

        if (!cancelled) {
          setMessages(
            data.conversation.messages?.length
              ? data.conversation.messages
              : [welcomeMessage]
          );
        }
      } catch (error) {
        console.error("Conversation loading error:", error);

        if (!cancelled) {
          setMessages([welcomeMessage]);
          alert(error.message);
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    };

    loadConversation();

    return () => {
      cancelled = true;
    };
  }, [activeConversationId]);

  // Create new conversation
  const createConversation = async (token) => {
    const response = await fetch(CONVERSATION_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to create conversation");
    }

    return data.conversation._id;
  };

  // Save message in MongoDB
  const saveMessage = async (
    id,
    role,
    text,
    token,
    emergency = false,
    sources = []
  ) => {
    const response = await fetch(
      `${CONVERSATION_API}/${id}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role,
          text,
          emergency,
          sources,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to save message");
    }

    return data;
  };

  // Start a new chat
  const startNewChat = () => {
    if (loading) return;

    setActiveConversationId(null);
    setMessages([welcomeMessage]);
    setInput("");
    setShowSidebar(false);
  };

  // Select an old chat
  const selectChat = (id) => {
    if (loading) return;

    setActiveConversationId(id);
    setInput("");
    setShowSidebar(false);
  };

  // Delete a conversation
  const deleteConversation = async (id) => {
    if (loading) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      const token = getToken();

      const response = await fetch(
        `${CONVERSATION_API}/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete chat");
      }

      setConversations((prev) =>
        prev.filter((chat) => chat._id !== id)
      );

      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([welcomeMessage]);
      }
    } catch (error) {
      alert(error.message);
    }
  };

  // Send message
  const handleSend = async (e) => {
    e.preventDefault();

    const userMessage = input.trim();

    if (!userMessage || loading || historyLoading) return;

    const token = getToken();

    if (!token) {
      alert("Please login again.");
      return;
    }

    setMessages((prev) => [
      ...prev,
      { role: "user", text: userMessage },
    ]);

    setInput("");
    setLoading(true);

    try {
      let currentId = activeConversationId;

      if (!currentId) {
        currentId = await createConversation(token);
        setActiveConversationId(currentId);
      }

      await saveMessage(currentId, "user", userMessage, token);

      const response = await fetch(AI_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,   
          history: messages
            .filter((msg) => msg.role === "user" || msg.role === "assistant")
            .slice(-10)
            .map((msg) => ({
              role: msg.role,
              text: msg.text,
            })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to get AI response");
      }

      const assistantReply = data.reply;
      const isEmergency = data.emergency === true;
      const sources = Array.isArray(data.sources) ? data.sources : [];

      await saveMessage(
        currentId,
        "assistant",
        assistantReply,
        token,
        isEmergency,
        sources
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: assistantReply,
          emergency: isEmergency,
          sources: sources,
        },
      ]);

      await fetchConversations();

    } catch (error) {
      console.error("Chat API error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Sorry! Something went wrong. Please try again. ❤️",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen h-screen bg-[#fff8f7] flex overflow-hidden">

      {/* Sidebar */}
      <aside
        className={`${showSidebar ? "flex" : "hidden"
          } md:flex w-72 shrink-0 bg-white border-r border-pink-100 flex-col absolute md:relative z-30 h-full`}
      >
        {/* Sidebar Header */}
        <div className="p-5 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-pink-600">
            Femmely ❤️
          </h1>

          <button
            onClick={() => setShowSidebar(false)}
            className="md:hidden text-gray-500"
          >
            <X size={22} />
          </button>
        </div>

        {/* New Chat */}
        <div className="px-4">
          <button
            onClick={startNewChat}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 text-white rounded-xl py-3 font-medium disabled:opacity-50"
          >
            <Plus size={19} />
            New Chat
          </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 mt-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Recent Conversations
          </h2>

          {conversations.length === 0 ? (
            <p className="text-sm text-gray-400 text-center mt-8">
              No previous chats yet.
            </p>
          ) : (
            <div className="space-y-2">
              {conversations.map((chat) => (
                <div
                  key={chat._id}
                  className={`flex items-center gap-2 rounded-xl p-3 group ${activeConversationId === chat._id
                    ? "bg-pink-100"
                    : "hover:bg-pink-50"
                    }`}
                >
                  <button
                    onClick={() => selectChat(chat._id)}
                    disabled={loading}
                    className="flex-1 min-w-0 flex items-center gap-2 text-left"
                  >
                    <MessageCircle
                      size={17}
                      className="text-pink-500 shrink-0"
                    />

                    <span className="text-sm text-gray-700 truncate">
                      {chat.title || "New Conversation"}
                    </span>
                  </button>

                  <button
                    onClick={() => deleteConversation(chat._id)}
                    disabled={loading}
                    title="Delete conversation"
                    className="text-gray-400 hover:text-red-500 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-pink-100">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-pink-600 text-sm"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>
        </div>
      </aside>

      {/* Main Chat */}
      <div className="flex-1 min-w-0 flex flex-col h-full">

        {/* Header */}
        <header className="bg-white border-b border-pink-100 p-4 flex items-center gap-4">
          <button
            onClick={() => setShowSidebar(!showSidebar)}
            className="text-gray-600 hover:text-pink-600"
          >
            <Menu size={23} />
          </button>

          <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center text-pink-600">
            <Heart size={22} />
          </div>

          <div>
            <h1 className="font-bold text-gray-800">
              Femmely AI Assistant
            </h1>
            <p className="text-xs text-green-600">
              Your personal wellness companion
            </p>
          </div>
        </header>

        {/* Messages */}
        <main className="flex-1 overflow-y-auto p-5">
          <div className="max-w-3xl mx-auto">

            <div className="text-center my-8">
              <Sparkles
                className="mx-auto text-pink-500 mb-3"
                size={30}
              />

              <h2 className="text-2xl font-bold text-gray-800">
                Your Safe Space ❤️
              </h2>

              <p className="text-gray-500 text-sm mt-2">
                Share what's on your mind. You can communicate
                in Hindi, English or Hinglish.
              </p>
            </div>

            <div className="space-y-5 pb-6">
              {historyLoading ? (
                <div className="flex justify-center py-10 text-pink-600">
                  <LoaderCircle className="animate-spin" size={28} />
                  <span className="ml-2">Loading conversation...</span>
                </div>
              ) : (
                messages.map((msg, index) => (
                  <div
                    key={msg._id || index}
                    className={`flex ${msg.role === "user"
                      ? "justify-end"
                      : "justify-start"
                      }`}
                  >
                    <div
                      className={`max-w-[85%] p-4 rounded-2xl ${msg.role === "user"
                        ? "bg-pink-500 text-white rounded-br-none"
                        : msg.emergency
                          ? "bg-red-50 text-red-800 border-2 border-red-300 shadow-sm rounded-bl-none"
                          : "bg-white text-gray-700 shadow-sm border border-pink-50 rounded-bl-none"
                        }`}
                    >
                      {msg.role === "user" ? (
                        <div className="whitespace-pre-wrap">{msg.text}</div>
                      ) : (
                        <>
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            p: ({ children }) => (
                              <p className="mb-3 last:mb-0 leading-7">{children}</p>
                            ),
                            strong: ({ children }) => (
                              <strong className="font-bold">{children}</strong>
                            ),
                            ul: ({ children }) => (
                              <ul className="list-disc pl-6 mb-3 space-y-2">
                                {children}
                              </ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="list-decimal pl-6 mb-3 space-y-2">
                                {children}
                              </ol>
                            ),
                            li: ({ children }) => (
                              <li className="pl-1">{children}</li>
                            ),
                            h1: ({ children }) => (
                              <h1 className="text-xl font-bold mb-3">{children}</h1>
                            ),
                            h2: ({ children }) => (
                              <h2 className="text-lg font-bold mb-3">{children}</h2>
                            ),
                            h3: ({ children }) => (
                              <h3 className="font-bold mb-2">{children}</h3>
                            ),
                          }}
                        >
                          {msg.text}
                        </ReactMarkdown>
                      </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white text-pink-600 shadow-sm border border-pink-50 p-4 rounded-2xl flex items-center gap-2">
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                    <span className="text-sm">
                      Femmely is thinking...
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="bg-white border-t border-pink-100 p-4"
        >
          <div className="max-w-3xl mx-auto flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Share your concern..."
              disabled={loading || historyLoading}
              className="flex-1 min-w-0 bg-pink-50 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-pink-300 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading || historyLoading}
              className="bg-pink-600 text-white p-3 rounded-xl disabled:opacity-50"
            >
              {loading ? (
                <LoaderCircle
                  size={20}
                  className="animate-spin"
                />
              ) : (
                <Send size={20} />
              )}
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-3">
            AI information is not a substitute for professional medical advice.
          </p>
        </form>
      </div >
    </div >
  );
}

export default ChatAssistant;
