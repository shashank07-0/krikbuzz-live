
import { Radio, CircleDot, Zap } from "lucide-react";

function BallFeed({ balls = [] }) {
  const recentBalls = [...balls].reverse();

  const getResult = (ball) => {
    if (ball.isWicket) return "WICKET";
    if (ball.extraType === "wide") return "WIDE";
    if (ball.extraType === "no-ball") return "NO BALL";
    if (ball.runs === 4) return "FOUR";
    if (ball.runs === 6) return "SIX";
    if (ball.runs === 0 && !ball.extras) return "DOT";
    return `${ball.runs + (ball.extras || 0)} RUN(S)`;
  };

  const getResultClass = (ball) => {
    if (ball.isWicket) return "wicket";
    if (ball.runs === 4 || ball.runs === 6) return "boundary";
    return "normal";
  };

  return (
    <section className="panel ball-feed">
      <div className="panel-heading">
        <div>
          <h2>Ball-by-ball commentary</h2>
          <p>Follow every delivery live</p>
        </div>

        <span className="live-tag">
          <Radio size={14} /> LIVE
        </span>
      </div>

      {recentBalls.length === 0 ? (
        <div className="empty-state">
          Waiting for the first delivery...
        </div>
      ) : (
        <div className="ball-list">
          {recentBalls.slice(0, 30).map((ball) => (
            <div className="ball-row" key={ball.seq}>
              <div className="ball-over">
                {ball.over}.{ball.ball}
              </div>

              <div className={`ball-result ${getResultClass(ball)}`}>
                {ball.isWicket ? (
                  <Zap size={15} />
                ) : (
                  <CircleDot size={15} />
                )}
                {getResult(ball)}
              </div>

              <div className="ball-commentary">
                <p>
                  {ball.commentary ||
                    "AI commentary is being generated..."}
                </p>
                <span>Ball #{ball.seq}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default BallFeed;
