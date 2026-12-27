
import { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import API from "../services/api";

function AskMatch({ matchId = "demo" }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! Ask me anything about the current match. For example, what's the score or current run rate?"
    }
  ]);
  const [loading, setLoading] = useState(false);

  const askQuestion = async (event) => {
    event.preventDefault();

    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    setMessages((previous) => [
      ...previous,
      { role: "user", text: userQuestion }
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await API.post(
        `/matches/${matchId}/ask`,
        { question: userQuestion }
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: response.data.answer
        }
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text:
            error.response?.data?.message ||
            "Sorry, I couldn't answer that question."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel ask-match">
      <div className="panel-heading">
        <div>
          <h2>Ask the Match</h2>
          <p>Get answers about live match statistics</p>
        </div>

        <Bot size={25} />
      </div>

      <div className="ask-intro">
        <Sparkles size={18} />
        Ask questions about scores, wickets, overs and run rate.
      </div>

      <div className="ask-messages">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`ask-message ${message.role}`}
          >
            <strong>
              {message.role === "assistant" ? "Krikbuzz AI" : "You"}
            </strong>
            <p>{message.text}</p>
          </div>
        ))}

        {loading && (
          <div className="ask-message assistant">
            <p>Checking live match data...</p>
          </div>
        )}
      </div>

      <form className="ask-form" onSubmit={askQuestion}>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about this match..."
          disabled={loading}
        />

        <button type="submit" disabled={loading || !question.trim()}>
          <Send size={17} />
        </button>
      </form>
    </section>
  );
}

export default AskMatch;
