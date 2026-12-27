
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Trophy,
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import API from "../services/api";

function Login() {
  const navigate = useNavigate();

  const [isSignup, setIsSignup] = useState(false);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (isSignup && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";

      const payload = isSignup
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await API.post(endpoint, payload);

      const { token, user } = response.data;

      // Check account role before storing login credentials.
      if (isAdminLogin && user.role !== "admin") {
        setError("Access denied. This account is not an administrator.");
        return;
      }

      if (!isAdminLogin && user.role === "admin") {
        setError("Please use the Admin Login option.");
        return;
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const switchLoginMode = (admin) => {
    setIsAdminLogin(admin);
    setIsSignup(false);
    setError("");
    setPassword("");
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-brand">
          <div className="login-logo">
            {isAdminLogin
              ? <ShieldCheck size={27} />
              : <Trophy size={27} />}
          </div>

          <h1>Krikbuzz</h1>
          <span>LIVE CRICKET EXPERIENCE</span>
        </div>

        <div className="login-heading">
          <h2>
            {isAdminLogin
              ? "Administrator Login"
              : isSignup
                ? "Create your account"
                : "Welcome back!"}
          </h2>

          <p>
            {isAdminLogin
              ? "Sign in to access the admin controls."
              : isSignup
                ? "Join the action and experience cricket live."
                : "Sign in to continue to your match centre."}
          </p>
        </div>

        <div className="login-switch">
          <button
            type="button"
            onClick={() => switchLoginMode(false)}
          >
            Fan Login
          </button>

          <button
            type="button"
            onClick={() => switchLoginMode(true)}
          >
            Admin Login
          </button>
        </div>

        <form onSubmit={handleSubmit}>

          {isSignup && !isAdminLogin && (
            <div className="login-input-group">
              <label>Full name</label>
              <div className="login-input">
                <User size={18} />
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="login-input-group">
            <label>Email address</label>
            <div className="login-input">
              <Mail size={18} />
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="login-input-group">
            <label>Password</label>
            <div className="login-input">
              <Lock size={18} />
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <div className="login-error">{error}</div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isAdminLogin
                ? "Admin Sign In"
                : isSignup
                  ? "Create Account"
                  : "Sign In"}

            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        {!isAdminLogin && (
          <div className="login-switch">
            {isSignup
              ? "Already have an account?"
              : "New to Krikbuzz?"}

            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
              }}
            >
              {isSignup ? "Sign In" : "Create Account"}
            </button>
          </div>
        )}

        <div className="login-footer">
          Powered by Krikbuzz Live
        </div>

      </div>
    </div>
  );
}

export default Login;
