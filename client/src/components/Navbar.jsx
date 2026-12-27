
import { Trophy, Radio, LogOut } from "lucide-react";

function Navbar({ user, onLogout }) {
  const links = [
    { label: "Match", href: "#match" },
    { label: "Predictions", href: "#predictions" },
    { label: "Leaderboard", href: "#leaderboard" },
    { label: "Fan Zone", href: "#fan-zone" },
    { label: "Ask AI", href: "#ask-ai" }
  ];

  return (
    <nav className="navbar">
      <div className="navbar-main">
        <a href="#match" className="brand">
          <div className="brand-icon">
            <Trophy size={22} />
          </div>

          <div>
            <h2>Krikbuzz</h2>
            <span>LIVE CRICKET</span>
          </div>
        </a>

        <div className="navbar-right">
          <span className="live-indicator">
            <Radio size={15} /> LIVE
          </span>

          <span className="username">{user?.name || "Fan"}</span>

          <button className="logout-btn" onClick={onLogout}>
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </div>

      <div className="navbar-links">
        {links.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
}

export default Navbar;
