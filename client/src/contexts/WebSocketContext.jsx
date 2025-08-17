/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

const WebSocketContext = createContext(null);

export const useGlobalWebSocket = () => {
  const ctx = useContext(WebSocketContext);
  if (!ctx)
    throw new Error("useGlobalWebSocket must be used within WebSocketProvider");
  return ctx;
};

export function WebSocketProvider({
  children,
  httpBase = "http://localhost:8000/ws",
  wsBase = "ws://localhost:8000/ws",
}) {
  const wsRef = useRef(null);
  const listenersRef = useRef(new Set());
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectTimeoutRef = useRef(null);
  const pingIntervalRef = useRef(null);

  const [isConnected, setIsConnected] = useState(false);
  const [clientId, setClientId] = useState(() => {
    // reuse existing client id if present
    return localStorage.getItem("client_id") || null;
  });
  const [error, setError] = useState(null);

  // Helper to notify all listeners with parsed JSON
  const _dispatchMessage = useCallback((event) => {
    try {
      console.log(event);
      const data = JSON.parse(event.data);
      for (const cb of listenersRef.current) {
        try {
          cb(data);
        } catch (e) {
          console.error("ws listener error", e);
        }
      }
    } catch (err) {
      console.error("Error parsing WS message", err);
    }
  }, []);

  // FIXED: Ping mechanism to keep connection alive
  const startPingInterval = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
    }

    pingIntervalRef.current = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        try {
          wsRef.current.send(JSON.stringify({ event: "request.ping" }));
        } catch (err) {
          console.error("Error sending ping:", err);
        }
      }
    }, 30000); // Ping every 30 seconds
  }, []);

  const stopPingInterval = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  }, []);

  // open socket (ensures we use saved clientId)
  const _connect = useCallback(
    async (explicitClientId = null) => {
      try {
        let id = explicitClientId || clientId;

        // If no client id exists, obtain from server (one-time)
        if (!id) {
          const res = await fetch(`${httpBase}/generate-client-id`);
          if (!res.ok) throw new Error("failed to get client id");
          const body = await res.json();
          id = body.client_id;
          localStorage.setItem("client_id", id);
          setClientId(id);
        }

        // FIXED: Close existing connection before creating new one
        if (wsRef.current) {
          try {
            wsRef.current.close(1000, "reconnecting");
          } catch (e) {
            console.warn("Error closing existing connection:", e);
          }
        }

        const url = `${wsBase}/${id}`;
        console.log("Connecting to WebSocket:", url);
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log("Global WebSocket connected", id);
          setIsConnected(true);
          setError(null);
          reconnectAttemptsRef.current = 0;
          startPingInterval(); // FIXED: Start ping after connection
        };

        ws.onmessage = _dispatchMessage;

        ws.onclose = (ev) => {
          console.log("Global WebSocket closed", ev.code, ev.reason);
          setIsConnected(false);
          stopPingInterval(); // FIXED: Stop ping on close

          // FIXED: Only try to reconnect for unexpected disconnections
          if (
            ev.code !== 1000 && // Normal closure
            ev.code !== 1001 && // Going away (page navigation)
            reconnectAttemptsRef.current < maxReconnectAttempts
          ) {
            reconnectAttemptsRef.current += 1;
            const delay = Math.min(2000 * reconnectAttemptsRef.current, 10000);
            console.log(
              `Attempting reconnect ${reconnectAttemptsRef.current} in ${delay}ms`
            );

            // Clear any existing timeout
            if (reconnectTimeoutRef.current) {
              clearTimeout(reconnectTimeoutRef.current);
            }

            reconnectTimeoutRef.current = setTimeout(() => {
              console.log("Reconnecting...");
              _connect(id);
            }, delay);
          } else if (ev.code === 1000 || ev.code === 1001) {
            console.log("WebSocket closed normally, not reconnecting");
          } else {
            console.log("Max reconnection attempts reached");
            setError("Connection lost. Please refresh the page.");
          }
        };

        ws.onerror = (err) => {
          console.error("Global WebSocket error", err);
          setError("WebSocket connection error");
        };
      } catch (err) {
        console.error("Global WS connect error", err);
        setError(String(err));
      }
    },
    [
      clientId,
      httpBase,
      wsBase,
      _dispatchMessage,
      startPingInterval,
      stopPingInterval,
    ]
  );

  // init on mount
  useEffect(() => {
    _connect().catch(console.error);

    // FIXED: Handle page visibility changes to maintain connection
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Page became visible, check connection
        if (wsRef.current?.readyState !== WebSocket.OPEN) {
          console.log("Page visible but WebSocket not open, reconnecting...");
          _connect().catch(console.error);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    // FIXED: Better cleanup on page unload
    const onBeforeUnload = () => {
      try {
        stopPingInterval();
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.close(1001, "page unloading");
        }
      } catch (e) {
        console.error("Error during cleanup:", e);
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
      stopPingInterval();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      // FIXED: Don't close the connection on provider unmount for navigation
      // Only close if the page is actually being unloaded
    };
  }, [_connect, stopPingInterval]);

  // Public API
  const sendMessage = useCallback((message) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(message));
        return true;
      } catch (err) {
        console.error("Error sending message:", err);
        return false;
      }
    }
    console.warn("Global WS is not open, state:", ws?.readyState);
    return false;
  }, []);

  const addMessageListener = useCallback((cb) => {
    listenersRef.current.add(cb);
    return () => {
      listenersRef.current.delete(cb);
    };
  }, []);

  const reconnect = useCallback(() => {
    // force reconnect: close then open again using stored clientId
    console.log("Manual reconnect requested");
    reconnectAttemptsRef.current = 0; // Reset counter
    try {
      if (wsRef.current) {
        wsRef.current.close(4000, "manual reconnect");
      }
    } catch (e) {
      console.warn("Error closing for manual reconnect:", e);
    }
    _connect(clientId);
  }, [_connect, clientId]);

  return (
    <WebSocketContext.Provider
      value={{
        ws: wsRef.current,
        isConnected,
        clientId,
        error,
        sendMessage,
        addMessageListener,
        reconnect,
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
}
