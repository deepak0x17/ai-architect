// src/contexts/WebSocketContext.jsx
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";
import { toast } from "react-toastify";

const WebSocketContext = createContext({
  isConnected: false,
  clientId: null,
  sendMessage: () => {},
  addMessageListener: () => () => {},
  connectionStatus: "disconnected",
});

export const useGlobalWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error(
      "useGlobalWebSocket must be used within a WebSocketProvider"
    );
  }
  return context;
};

export const WebSocketProvider = ({ children, baseUrl }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [clientId, setClientId] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  const wsRef = useRef(null);
  const messageListenersRef = useRef(new Set());
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectDelay = 3000;

  // Generate client ID
  const generateClientId = useCallback(() => {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  // Send message through WebSocket
  const sendMessage = useCallback(
    (message) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        try {
          const messageWithMeta = {
            ...message,
            timestamp: Date.now(),
            client_id: clientId,
          };

          // Map frontend message types to backend expected format
          let formattedMessage;

          switch (message.type) {
            case "text_message":
              formattedMessage = {
                event: "request.text",
                data: { message: message.message },
              };
              break;

            case "voice_message":
              formattedMessage = {
                event: "request.voice",
                data: { audio_data: message.audio_data },
              };
              break;

            case "mode_change":
              formattedMessage = {
                event: "request.mode_change",
                data: { mode: message.mode },
              };
              break;

            default:
              formattedMessage = messageWithMeta;
          }

          wsRef.current.send(JSON.stringify(formattedMessage));
          console.log(
            "📤 Message sent:",
            formattedMessage.event,
            formattedMessage.data
          );
        } catch (error) {
          console.error("Error sending message:", error);
          toast.error("Failed to send message");
        }
      } else {
        console.warn("WebSocket not connected. Message not sent:", message);
        toast.warning("Not connected. Message not sent.");
      }
    },
    [clientId]
  );

  // Add message listener
  const addMessageListener = useCallback((listener) => {
    messageListenersRef.current.add(listener);

    // Return cleanup function
    return () => {
      messageListenersRef.current.delete(listener);
    };
  }, []);

  // Broadcast message to all listeners
  const broadcastMessage = useCallback((message) => {
    messageListenersRef.current.forEach((listener) => {
      try {
        listener(message);
      } catch (error) {
        console.error("Error in message listener:", error);
      }
    });
  }, []);

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    const id = clientId || generateClientId();
    if (!clientId) setClientId(id);

    const wsUrl = `${baseUrl}/${id}`;
    console.log("🔌 Connecting to WebSocket:", wsUrl);

    setConnectionStatus("connecting");

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log("✅ WebSocket connected");
        setIsConnected(true);
        setConnectionStatus("connected");
        reconnectAttemptsRef.current = 0;

        // Send initial ping
        setTimeout(() => {
          sendMessage({ event: "request.ping" });
        }, 1000);

        toast.success("Connected to server", {
          autoClose: 2000,
          toastId: "ws_connected",
        });
      };

      wsRef.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log("📥 Message received:", message.event, message.data);

          // Broadcast to all listeners
          broadcastMessage(message);
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log("🔌 WebSocket closed:", event.code, event.reason);
        setIsConnected(false);
        setConnectionStatus("disconnected");

        // Attempt reconnection if not intentional close
        if (
          event.code !== 1000 &&
          reconnectAttemptsRef.current < maxReconnectAttempts
        ) {
          setConnectionStatus("reconnecting");
          reconnectAttemptsRef.current += 1;

          console.log(
            `🔄 Reconnecting... Attempt ${reconnectAttemptsRef.current}/${maxReconnectAttempts}`
          );

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectDelay * reconnectAttemptsRef.current);

          toast.warning(
            `Connection lost. Reconnecting... (${reconnectAttemptsRef.current}/${maxReconnectAttempts})`,
            {
              autoClose: false,
              toastId: "ws_reconnecting",
            }
          );
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          setConnectionStatus("failed");
          toast.error("Failed to reconnect. Please refresh the page.", {
            autoClose: false,
            toastId: "ws_failed",
          });
        }
      };

      wsRef.current.onerror = (error) => {
        console.error("❌ WebSocket error:", error);
        setConnectionStatus("error");
        toast.error("Connection error occurred", {
          toastId: "ws_error",
        });
      };
    } catch (error) {
      console.error("Error creating WebSocket:", error);
      setConnectionStatus("error");
      toast.error("Failed to create connection");
    }
  }, [baseUrl, clientId, generateClientId, sendMessage, broadcastMessage]);

  // Disconnect WebSocket
  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close(1000, "Intentional disconnect");
      wsRef.current = null;
    }

    setIsConnected(false);
    setConnectionStatus("disconnected");
  }, []);

  // Initialize connection on mount
  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  // Handle visibility change (reconnect when tab becomes visible)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        !isConnected &&
        connectionStatus !== "connecting"
      ) {
        console.log("🔄 Tab became visible, attempting to reconnect...");
        connect();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isConnected, connectionStatus, connect]);

  // Heartbeat to keep connection alive
  useEffect(() => {
    if (!isConnected) return;

    const heartbeat = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        sendMessage({ event: "request.ping" });
      }
    }, 30000); // Send ping every 30 seconds

    return () => clearInterval(heartbeat);
  }, [isConnected, sendMessage]);

  const value = {
    isConnected,
    clientId,
    connectionStatus,
    sendMessage,
    addMessageListener,
    connect,
    disconnect,
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};
