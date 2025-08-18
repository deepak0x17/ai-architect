// src/contexts/ThemeContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";

// Your specified color palette
export const colors = {
  primary: "#182430", // Dark blue-gray
  accent: "#00afaa", // Teal
  secondary: "#105d6d", // Deep teal

  // Extended palette for better theming
  light: {
    background: "#ffffff",
    surface: "#f8fafc",
    surfaceHover: "#f1f5f9",
    text: "#0f172a",
    textSecondary: "#475569",
    textMuted: "#64748b",
    border: "#e2e8f0",
    borderHover: "#cbd5e1",
  },
  dark: {
    background: "#0f172a",
    surface: "#1e293b",
    surfaceHover: "#334155",
    text: "#f8fafc",
    textSecondary: "#cbd5e1",
    textMuted: "#94a3b8",
    border: "#334155",
    borderHover: "#475569",
  },
};

const ThemeContext = createContext({
  theme: "light",
  toggleTheme: () => {},
  colors: colors,
});

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    // Check localStorage for saved theme preference
    const saved = localStorage.getItem("theme");
    if (saved) return saved;

    // Check system preference
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;

    // Remove existing theme classes
    root.classList.remove("light", "dark");

    // Add current theme class
    root.classList.add(theme);

    // Set CSS custom properties for colors
    const colorScheme = theme === "dark" ? colors.dark : colors.light;

    Object.entries(colorScheme).forEach(([key, value]) => {
      root.style.setProperty(`--color-${key}`, value);
    });

    // Set primary colors
    root.style.setProperty("--color-primary", colors.primary);
    root.style.setProperty("--color-accent", colors.accent);
    root.style.setProperty("--color-secondary", colors.secondary);
  }, [theme]);

  const value = {
    theme,
    toggleTheme,
    colors,
    isDark: theme === "dark",
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
