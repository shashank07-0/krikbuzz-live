
import { useCallback, useEffect, useState } from "react";
import { Trophy, RefreshCw, Medal } from "lucide-react";
import API from "../services/api";

function Leaderboard({ matchId = "demo" }) {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = useCallback(async () => {
    try {
      setError("");

      const response = await API.get(
        `/matches/${matchId}/leaderboard`
      );

      setLeaderboard(response.data.leaderboard || []);
    } catch (err) {
      setError("Unable to load leaderboard.");
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    fetchLeaderboard();

    const interval = setInterval(fetchLeaderboard, 10000);

    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  return (
    <section className="panel leaderboard-panel">
      <div className="panel-heading">
        <div>
          <h2>Fan Leaderboard</h2>
          <p>Top prediction performers</p>
        </div>
        <Trophy size={25} />
      </div>

      {loading ? (
        <p className="leaderboard-empty">Loading rankings...</p>
      ) : error ? (
        <p className="leaderboard-error">{error}</p>
      ) : leaderboard.length === 0 ? (
        <div className="leaderboard-empty">
          No prediction points yet. Be the first!
        </div>
      ) : (
        <div className="leaderboard-list">
          {leaderboard.map((player, index) => (
            <div className="leaderboard-item" key={player.userId}>
              <div className="leaderboard-player">
                <span className={`rank rank-${index + 1}`}>
                  {index < 3 ? <Medal size={17} /> : `#${index + 1}`}
                </span>

                <div>
                  <strong>{player.name || "Fan"}</strong>
                  <small>
                    {player.predictions || 0} predictions
                  </small>
                </div>
              </div>

              <strong className="leaderboard-points">
                {player.totalPoints ?? player.points ?? 0} pts
              </strong>
            </div>
          ))}
        </div>
      )}

      <button
        className="leaderboard-refresh"
        onClick={fetchLeaderboard}
        disabled={loading}
      >
        <RefreshCw size={15} />
        Refresh leaderboard
      </button>
    </section>
  );
}

export default Leaderboard;
