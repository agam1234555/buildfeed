"use client";

import { useActivityFeed } from "@/hooks/useActivityFeed";
import { IconBroadcast } from "@tabler/icons-react";

export function LiveFeed() {
  const activities = useActivityFeed();

  if (activities.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 max-w-sm w-full z-50 flex flex-col gap-2">
      {activities.slice(0, 3).map((act, i) => (
        <div key={act.id + i} className="bg-bg2 border-[0.5px] border-green shadow-[0_0_10px_rgba(0,230,118,0.15)] rounded-lg p-3 text-xs flex gap-3 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="shrink-0 mt-0.5">
            <IconBroadcast size={14} className="text-green animate-pulse" />
          </div>
          <div>
            <div className="font-mono font-semibold text-t1">{act.builder_name}</div>
            <div className="text-t2 mt-1">{act.description}</div>
            <div className="text-[9px] text-t3 font-mono mt-1.5">{new Date(act.timestamp).toLocaleTimeString()}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
