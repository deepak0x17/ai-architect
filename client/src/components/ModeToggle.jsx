import React from "react";
import { MessageSquare, Mic } from "lucide-react";

const ModeToggle = ({ mode, onModeChange, disabled = false }) => {
  return (
    <div className="flex items-center space-x-1 bg-[#1a1a1a] rounded-full p-1 h-12">
      {/* Text Mode Button */}
      <button
        onClick={() => onModeChange("text")}
        disabled={disabled}
        className={`
          flex items-center space-x-2 px-4 h-full rounded-full transition-all duration-200
          ${
            mode === "text"
              ? "bg-blue-500 text-white shadow-lg"
              : "text-gray-400 hover:text-white hover:bg-gray-800"
          }
          ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
        `}
      >
        <MessageSquare className="w-4 h-4" />
        <span className="text-sm font-medium">Text</span>
      </button>

      {/* Voice Mode Button */}
      <button
        onClick={() => onModeChange("voice")}
        disabled={disabled}
        className={`
          flex items-center space-x-2 px-4 py-2 rounded-full transition-all duration-200
          ${
            mode === "voice"
              ? "bg-red-500 text-white shadow-lg"
              : "text-gray-400 hover:text-white hover:bg-gray-800"
          }
          ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
        `}
      >
        <Mic className="w-4 h-4" />
        <span className="text-sm font-medium">Voice</span>
      </button>
    </div>
  );
};

export default ModeToggle;
