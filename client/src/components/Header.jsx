import { ShieldCheck } from "lucide-react";
import React from "react";
import { Link, useLocation } from "react-router-dom";

const Header = () => {
  const location = useLocation();

  const isActive = (path) =>
    location.pathname === path
      ? "bg-slate-800 dark:bg-slate-600 text-white shadow-sm"
      : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600";

  return (
    <div className="flex justify-between items-center px-6 py-2 shadow-sm bg-transparent border-b border-slate-200 dark:border-slate-700">
      <h1 className="flex items-center gap-2 text-xl font-semibold text-slate-800 dark:text-slate-200">
        <span>
          <ShieldCheck strokeWidth={2.5} absoluteStrokeWidth />
        </span>
        <span>Secure Design Architect</span>
      </h1>

      <div className="flex space-x-2">
        <Link to="/chat">
          <button
            className={`px-4 py-2 rounded-xl transition-all duration-200 text-sm font-medium ${isActive(
              "/chat"
            )}`}
          >
            Chat
          </button>
        </Link>
        <Link to="/architecture">
          <button
            className={`px-4 py-2 rounded-xl transition-all duration-200 text-sm font-medium ${isActive(
              "/architecture"
            )}`}
          >
            Architecture
          </button>
        </Link>
      </div>
    </div>
  );
};

export default Header;
