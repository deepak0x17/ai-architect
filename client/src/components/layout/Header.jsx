// src/components/layout/Header.jsx
import React from "react";
import { ShieldCheck, MessageSquare, Layers } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ThemeToggle from "../ui/ThemeToggle";
import { useTheme } from "../../contexts/ThemeContext";

const Header = () => {
  const location = useLocation();
  const { isDark } = useTheme();

  const isActive = (path) =>
    location.pathname === path
      ? "bg-primary text-white shadow-lg scale-105"
      : "bg-surface hover:bg-surfaceHover text-textSecondary hover:text-text";

  const navigationItems = [
    {
      path: "/chat",
      label: "Chat",
      icon: MessageSquare,
      description: "Requirements gathering",
    },
    {
      path: "/architecture",
      label: "Architecture",
      icon: Layers,
      description: "Generate diagrams",
    },
  ];

  return (
    <header className="bg-background border-b border-border backdrop-blur-sm bg-background/80 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Title */}
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-accent to-secondary rounded-xl blur opacity-20"></div>
              <div className="relative bg-gradient-to-br from-accent to-secondary p-2 rounded-xl">
                <ShieldCheck className="w-6 h-6 text-white" strokeWidth={2.5} />
              </div>
            </div>

            <div className="flex flex-col">
              <h1 className="text-xl font-bold text-text tracking-tight">
                Secure Design Architect
              </h1>
              <p className="text-xs text-textMuted hidden sm:block">
                AI-Powered Architecture Assistant
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <Link key={item.path} to={item.path}>
                  <button
                    className={`
                      flex items-center space-x-2 px-4 py-2 rounded-xl 
                      transition-all duration-300 ease-in-out font-medium text-sm
                      hover:shadow-md active:scale-95 group
                      ${active}
                    `}
                    title={item.description}
                  >
                    <Icon className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                    <span>{item.label}</span>
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* Mobile Navigation */}
          <nav className="flex md:hidden items-center space-x-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <Link key={item.path} to={item.path}>
                  <button
                    className={`
                      flex items-center justify-center w-10 h-10 rounded-xl 
                      transition-all duration-300 ease-in-out
                      hover:shadow-md active:scale-95
                      ${active}
                    `}
                    title={item.description}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* Theme Toggle */}
          <div className="flex items-center space-x-2">
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Progress bar (can be used for loading states) */}
      <div className="h-0.5 bg-border">
        <div className="h-full bg-gradient-to-r from-accent to-secondary w-0 transition-all duration-300"></div>
      </div>
    </header>
  );
};

export default Header;
