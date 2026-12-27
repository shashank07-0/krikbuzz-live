
import { useEffect, useRef, useState } from "react";
import { Send, MessageCircle } from "lucide-react";
import API from "../services/api";

function FanChat({ matchId = "demo" }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const seenMessagesRef = useRef(new Set());

  useEffect(() => {
    let stopped = false;

    const connectSocket = () => {
      if (stopped) return;

      const socket = new WebSocket(
        `ws://localhost:5000/ws?matchId=${encodeURIComponent(matchId)}&since=0`
      );

      socketRef.current = socket;

      socket.onopen = () => {
        if (stopped) {
          socket.close();
          return;
        }

        setConnected(true);
        setError("");
        reconnectAttemptsRef.current = 0;
        console.log("Fan chat WebSocket connected");
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type !== "chat") return;

          const id = String(
            data.id || data._id ||
            `${data.userId}-${data.createdAt}-${data.text}`
          );

          if (seenMessagesRef.current.has(id)) return;

          seenMessagesRef.current.add(id);
          setMessages((previous) => [...previous, data].slice(-100));
        } catch (err) {
          console.error("Invalid chat message:", err);
        }
      };

      socket.onerror = () => {
        console.error("Fan chat WebSocket connection error");
      };

      socket.onclose = () => {
        if (stopped) return;

        setConnected(false);
        setError("Live chat disconnected. Reconnecting...");

        const delay = Math.min(
          1000 * 2 ** reconnectAttemptsRef.current,
          10000
        );

        reconnectAttemptsRef.current += 1;

        reconnectTimerRef.current = setTimeout(
          connectSocket,
          delay
        );
      };
    };

    connectSocket();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimerRef.current);

      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [matchId]);

  const sendMessage = async (event) => {
    event.preventDefault();

    const messageText = text.trim();

    if (!messageText || loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await API.post(
        `/matches/${matchId}/chat`,
        { text: messageText }
      );

      const chat = response.data.chat;

      if (chat) {
        const id = String(chat.id || chat._id);

        if (!seenMessagesRef.current.has(id)) {
          seenMessagesRef.current.add(id);
          setMessages((previous) => [...previous, chat].slice(-100));
        }
      }

      setText("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to send message."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel fan-chat">
      <div className="panel-heading">
        <div>
          <h2>Fan zone</h2>
          <p>
            {connected
              ? "Connected • Chat with fellow cricket fans"
              : "Connecting to live chat..."}
          </p>
        </div>

        <MessageCircle size={23} />
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <p className="empty-state">
            No messages yet. Start the conversation!
          </p>
        ) : (
          messages.slice(-50).map((message, index) => (
            <div
              className="chat-message"
              key={message.id || message._id || index}
            >
              <strong>{message.username || "Fan"}</strong>
              <p>{message.text}</p>
            </div>
          ))
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <form className="chat-form" onSubmit={sendMessage}>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Share your thoughts..."
          maxLength={500}
        />

        <button
          type="submit"
          disabled={loading || !text.trim()}
        >
          <Send size={17} />
        </button>
      </form>

      <small className="chat-note">
        Messages are checked by moderation.
      </small>
    </section>
  );
}

export default FanChat;
