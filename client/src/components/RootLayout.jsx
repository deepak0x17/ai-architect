import React from "react";
import Header from "./Header";
import { Outlet } from "react-router-dom";

const RootLayout = () => {
  return (
    <div className="h-screen bg-slate-50 dark:bg-slate-900 flex flex-col">
      {/* Fixed Header */}
      <div className="shrink-0">
        <Header />
      </div>

      {/* Scrollable Content Below Header */}
      <div className="flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  );
};

export default RootLayout;
