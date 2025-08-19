// src/components/layout/RootLayout.jsx
import React from "react";
import Header from "./Header";
import { Outlet } from "react-router-dom";
import { ThemeProvider } from "../../contexts/ThemeContext";

const RootLayout = () => {
  return (
    <ThemeProvider>
      {/* <div className="min-h-screen bg-background flex flex-col"> */}
      {/* Fixed Header */}
      {/* <div className="flex-shrink-0"> */}
      <Header />
      {/* </div> */}

      {/* Main Content */}
      {/* <main className="flex-1 overflow-hidden"> */}
      <Outlet />
      {/* </main> */}
      {/* </div> */}
    </ThemeProvider>
  );
};

export default RootLayout;
