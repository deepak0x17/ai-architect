// src/App.jsx
import React from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { Provider } from "react-redux";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import RootLayout from "./components/layout/RootLayout";
import ChatPage from "./pages/ChatPage";
import ArchitecturePage from "./pages/ArchitecturePage";
import { WebSocketProvider } from "./contexts/WebSocketContext";
import store from "./store";

// Import global styles
import "./styles/globals.css";

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RootLayout />}>
      <Route index element={<Navigate to="/chat" replace />} />
      <Route path="chat" element={<ChatPage />} />
      <Route path="architecture" element={<ArchitecturePage />} />
    </Route>
  )
);

const App = () => {
  return (
    <Provider store={store}>
      <WebSocketProvider baseUrl="ws://localhost:8000/ws">
        <RouterProvider router={router} />

        {/* Toast Container with custom styling */}
        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="colored"
          className="toast-container"
          toastClassName="toast-item"
        />
      </WebSocketProvider>
    </Provider>
  );
};

export default App;
