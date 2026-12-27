
import { useEffect, useState } from "react";
import { Target, CheckCircle, Lock } from "lucide-react";
import API from "../services/api";

function PredictionPanel({ match }) {
  const [bucket, setBucket] = useState("6-10");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const legalBalls = match?.legalBalls || 0;

  const upcomingOver =
    legalBalls === 0
      ? 1
      : Math.floor((legalBalls - 1) / 6) + 2;

  useEffect(() => {
    setSubmitted(false);
    setMessage("");
  }, [match?.innings, upcomingOver]);

  const submitPrediction = async () => {
    if (!match || loading || submitted) return;

    setLoading(true);
    setMessage("");

    try {
      await API.post(`/matches/${match.matchId}/predictions`, {
        innings: match.innings,
        over: upcomingOver,
        bucket
      });

      setSubmitted(true);
      setMessage("Prediction submitted successfully!");

    } catch (error) {
      const status = error.response?.status;

      if (status === 409) {
        setSubmitted(true);
        setMessage(
          error.response?.data?.message ||
          "Prediction already submitted or window closed."
        );
      } else {
        setMessage(
          error.response?.data?.message ||
          "Unable to submit prediction."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel prediction-panel">
      <div className="panel-heading">
        <div>
          <h2>Predict the Over</h2>
          <p>How many runs will be scored?</p>
        </div>
        <Target size={24} />
      </div>

      <div className="prediction-info">
        <span>INNINGS {match?.innings || "-"}</span>
        <strong>OVER {upcomingOver}</strong>
      </div>

      <div className="prediction-options">
        {["0-5", "6-10", "11+"].map((option) => (
          <button
            key={option}
            type="button"
            className={bucket === option ? "active" : ""}
            onClick={() => setBucket(option)}
            disabled={loading || submitted || !match}
          >
            {option} runs
          </button>
        ))}
      </div>

      <button
        className="submit-btn"
        onClick={submitPrediction}
        disabled={loading || submitted || !match}
      >
        {loading
          ? "Submitting..."
          : submitted
            ? "Prediction Submitted"
            : "Submit Prediction"}
      </button>

      {message && (
        <div
          className={`prediction-message ${
            submitted ? "success" : "error"
          }`}
          role="status"
        >
          {submitted ? <CheckCircle size={16} /> : <Lock size={16} />}
          {message}
        </div>
      )}

      <p className="prediction-note">
        One prediction per fan per over. Exact: 10 points. Adjacent: 3 points.
      </p>
    </section>
  );
}

export default PredictionPanel;
