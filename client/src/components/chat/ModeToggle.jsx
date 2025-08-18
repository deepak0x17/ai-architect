// src/components/chat/ModeToggle.jsx
import React from "react";
import { MessageSquare, Mic } from "lucide-react";
import { Card } from "../ui/Card";

const ModeToggle = ({ mode, onModeChange, disabled = false }) => {
  const modes = [
    {
      id: "text",
      label: "Text",
      icon: MessageSquare,
      description: "Type your messages",
      color: "text-accent",
    },
    {
      id: "voice",
      label: "Voice",
      icon: Mic,
      description: "Speak your messages",
      color: "text-red-500",
    },
  ];

  return (
    <Card className="p-1.5 shadow-md hover:shadow-lg transition-all duration-300 backdrop-blur-sm">
      <div className="flex items-center space-x-1">
        {modes.map((modeOption) => {
          const Icon = modeOption.icon;
          const isActive = mode === modeOption.id;

          return (
            <button
              key={modeOption.id}
              onClick={() => onModeChange(modeOption.id)}
              disabled={disabled}
              className={`
                flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium text-sm
                transition-all duration-300 ease-in-out group
                ${
                  isActive
                    ? `bg-gradient-to-r from-primary to-secondary text-white shadow-lg scale-105`
                    : `text-textSecondary hover:text-text hover:bg-surface`
                }
                ${
                  disabled
                    ? "opacity-50 cursor-not-allowed"
                    : "cursor-pointer hover:scale-105 active:scale-95"
                }
              `}
              title={modeOption.description}
            >
              <Icon
                className={`
                  w-4 h-4 transition-all duration-300
                  ${
                    isActive
                      ? "text-white"
                      : `${modeOption.color} group-hover:scale-110`
                  }
                `}
              />
              <span className="font-medium">{modeOption.label}</span>

              {/* Active indicator */}
              {isActive && (
                <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
              )}
            </button>
          );
        })}
      </div>

      {/* Mode description */}
      <div className="mt-2 px-2">
        <p className="text-xs text-textMuted text-center">
          {mode === "text"
            ? "Type your requirements and questions"
            : "Speak naturally to describe your needs"}
        </p>
      </div>
    </Card>
  );
};

export default ModeToggle;
