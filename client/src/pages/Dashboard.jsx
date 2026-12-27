
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

import Navbar from "../components/Navbar";
import Scoreboard from "../components/Scoreboard";
import BallFeed from "../components/BallFeed";
import PredictionPanel from "../components/PredictionPanel";
import Leaderboard from "../components/Leaderboard";
import FanChat from "../components/FanChat";
import AskMatch from "../components/AskMatch";

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [error, setError] = useState("");
  const lastSeqRef = useRef(0);

  const loadMatch = useCallback(async () => {
    try {
      const response = await API.get("/matches");
      const demoMatch = response.data.matches.find(
        (item) => item.matchId === "demo"
      );
      if (demoMatch) setMatch(demoMatch);
    } catch {
      setError("Unable to load match details.");
    }
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  useEffect(() => {
    let socket;
    let reconnectTimer;
    let stopped = false;

    const connect = async () => {
      try {
        await loadMatch();

        const response = await API.get("/matches/demo/balls?since=0");
        if (stopped) return;

        const initialBalls = response.data.balls || [];
        setBalls(initialBalls);

        if (initialBalls.length) {
          lastSeqRef.current = initialBalls[initialBalls.length - 1].seq;
        }

        socket = new WebSocket(
          `ws://localhost:5000/ws?matchId=demo&since=${lastSeqRef.current}`
        );

        socket.onmessage = (event) => {
          const data = JSON.parse(event.data);

          if (data.type === "ball") {
            if (data.seq <= lastSeqRef.current) return;
            lastSeqRef.current = data.seq;

            setBalls((previous) => [...previous, data].slice(-100));

            setMatch((previous) => {
              if (!previous) return previous;

              // Refresh the scoreboard when a new innings begins.
              if (data.innings !== previous.innings) {
                loadMatch();
                return previous;
              }

              return {
                ...previous,
                runs: previous.runs + data.runs + data.extras,
                wickets: previous.wickets + (data.isWicket ? 1 : 0),
                legalBalls:
                  previous.legalBalls + (data.legal ? 1 : 0),
                lastSeq: data.seq,
              };
            });
          }

          if (data.type === "commentary") {
            setBalls((previous) =>
              previous.map((ball) =>
                ball.seq === data.seq
                  ? { ...ball, commentary: data.commentary }
                  : ball
              )
            );
          }
        };

        socket.onclose = () => {
          if (!stopped) {
            reconnectTimer = setTimeout(connect, 2000);
          }
        };
      } catch (err) {
        if (!stopped) {
          setError("Unable to connect to the live match.");
        }
      }
    };

    connect();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [loadMatch]);

  return (
  <div className="dashboard">
    <Navbar user={user} onLogout={logout} />

    <main className="dashboard-content">
      <section id="match" className="welcome-section">
        <h1>Match Centre</h1>
        <p>Follow every ball. Predict every over. Own the game.</p>
      </section>

      {error && <div className="error-message">{error}</div>}

      <div className="match-layout">

        {/* LEFT SIDE */}
        <div className="match-main-column">
          <section className="scoreboard-section">
            <Scoreboard match={match} />
          </section>

          <section id="commentary" className="section-anchor">
            <BallFeed balls={balls} />
          </section>
        </div>

        {/* RIGHT SIDE */}
        <aside className="match-sidebar">

          <section id="leaderboard" className="section-anchor">
            <Leaderboard matchId="demo" />
          </section>

          <section id="fan-zone" className="section-anchor">
            <FanChat matchId="demo" />
          </section>

          <section id="predictions" className="section-anchor">
            <PredictionPanel match={match} />
          </section>

          <section id="ask-ai" className="section-anchor">
            <AskMatch matchId="demo" />
          </section>

        </aside>
      </div>
    </main>
  </div>
);
}

export default Dashboard;
