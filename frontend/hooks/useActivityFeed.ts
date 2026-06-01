"use client";

import { useEffect, useState, useRef } from "react";
import { WS_BASE_URL } from "@/services/api";

export interface LiveActivity {
  id: string;
  builder_name: string;
  github_username: string;
  repo_name?: string;
  event_type: string;
  description: string;
  timestamp: string;
}

export function useActivityFeed() {
  const [activities, setActivities] = useState<LiveActivity[]>([]);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // TODO: Enable when backend supports WebSockets
    return;
    // Connect to WebSocket
    const connect = () => {
      try {
        const ws = new WebSocket(`${WS_BASE_URL}/activity`);
        socketRef.current = ws;

        ws.onmessage = (event) => {
          if (event.data === "pong") return;
          try {
            const data: LiveActivity = JSON.parse(event.data);
            setActivities((prev) => [data, ...prev].slice(0, 50)); // Keep last 50
          } catch (e) {
            console.error("Failed to parse WebSocket message", e);
          }
        };

        ws.onerror = (error) => {
          console.warn("[WebSocket] Connection issue (reconnecting...):", error);
        };

        ws.onclose = () => {
          // Reconnect after 3 seconds
          setTimeout(connect, 3000);
        };
      } catch (error) {
        console.error("WebSocket setup error", error);
      }
    };

    connect();

    // Ping every 30s to keep connection alive
    const interval = setInterval(() => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send("ping");
      }
    }, 30000);

    return () => {
      clearInterval(interval);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  return activities;
}
