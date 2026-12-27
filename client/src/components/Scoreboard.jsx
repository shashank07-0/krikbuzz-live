
import { Activity, CircleDot, TrendingUp } from "lucide-react";

function Scoreboard({ match }) {
  if (!match) {
    return (
      <section className="scoreboard loading-card">
        Loading live match...
      </section>
    );
  }

  const overs = `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

  const runRate =
    match.legalBalls > 0
      ? ((match.runs / match.legalBalls) * 6).toFixed(2)
      : "0.00";

  return (
    <section className="scoreboard">
      <div className="scoreboard-top">
        <div>
          <span className="match-label">
            <span className="live-dot" /> LIVE MATCH
          </span>
          <h2>{match.teamA} <span>vs</span> {match.teamB}</h2>
          <p>Demo International Match</p>
        </div>

        <div className="innings-badge">
          INNINGS {match.innings}
        </div>
      </div>

      <div className="score-main">
        <div>
          <span className="score-label">CURRENT SCORE</span>
          <h1>
            {match.runs}
            <span>/{match.wickets}</span>
          </h1>
          <p>Overs: {overs}</p>
        </div>

        <div className="score-stats">
          <div className="stat-item">
            <Activity size={18} />
            <span>Run rate</span>
            <strong>{runRate}</strong>
          </div>

          <div className="stat-item">
            <CircleDot size={18} />
            <span>Legal balls</span>
            <strong>{match.legalBalls}</strong>
          </div>

          <div className="stat-item">
            <TrendingUp size={18} />
            <span>Match status</span>
            <strong>{match.status || "Live"}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Scoreboard;
