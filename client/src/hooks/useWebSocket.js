import { useState, useEffect, useRef, useCallback } from "react";

const useWebSocket = (url) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = useCallback(() => {
    if (!url) {
      console.warn("WebSocket URL is null or empty, skipping connect");
      return;
    }
    try {
      const ws = new WebSocket(url);

      ws.onopen = () => {
        console.log("WebSocket connected");
        setIsConnected(true);
        setError(null);
        reconnectAttempts.current = 0;
      };

      ws.onclose = (event) => {
        console.log("WebSocket disconnected:", event.code, event.reason);
        setIsConnected(false);

        // Attempt to reconnect if not a clean close
        if (
          event.code !== 1000 &&
          reconnectAttempts.current < maxReconnectAttempts
        ) {
          reconnectAttempts.current += 1;
          console.log(
            `Attempting to reconnect... (${reconnectAttempts.current}/${maxReconnectAttempts})`
          );
          setTimeout(connect, 2000 * reconnectAttempts.current);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        setError("Connection error occurred");
      };

      setSocket(ws);
    } catch (err) {
      console.error("Failed to create WebSocket:", err);
      setError("Failed to connect to server");
    }
  }, [url]);

  useEffect(() => {
    connect();

    return () => {
      if (socket) {
        socket.close(1000 * 5, "Component unmounting");
      }
    };
  }, [connect]);

  const sendMessage = useCallback(
    (message) => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message));
        return true;
      }
      console.warn("WebSocket is not connected");
      return false;
    },
    [socket]
  );

  const addMessageListener = useCallback(
    (callback) => {
      if (socket) {
        const handleMessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            callback(data);
          } catch (err) {
            console.error("Error parsing WebSocket message:", err);
          }
        };

        socket.addEventListener("message", handleMessage);

        return () => {
          socket.removeEventListener("message", handleMessage);
        };
      }
    },
    [socket]
  );

  return {
    socket,
    isConnected,
    error,
    sendMessage,
    addMessageListener,
    reconnect: connect,
  };
};

export default useWebSocket;
