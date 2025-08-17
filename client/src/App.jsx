import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  Navigate,
  RouterProvider,
} from "react-router-dom";

import RootLayout from "./components/RootLayout";
import ChatPage from "./pages/ChatPage";
import ArchitecturePage from "./pages/ArchitecturePage";
import { WebSocketProvider } from "./contexts/WebSocketContext";
import { ToastContainer } from "react-toastify";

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
    <>
      <WebSocketProvider baseUrl="ws://localhost:8000/ws">
        <ToastContainer />
        <RouterProvider router={router} />
      </WebSocketProvider>
    </>
  );
};

export default App;
