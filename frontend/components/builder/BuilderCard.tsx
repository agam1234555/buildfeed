'use client';
import { cn } from "@/services/utils";
import { useRouter } from "next/navigation";

export type AvatarColor = 'green' | 'blue' | 'purple' | 'orange' | 't2';

interface BuilderCardProps {
  name: string;
  username: string;
  avatarInitials: string;
  avatarColor: AvatarColor;
  lastCommitTime: string;
  shippedCount: number;
  momentumScore: number;
  momentumStatus: string;
  isVerified?: boolean;
  stackTags: React.ReactNode;
  projects: React.ReactNode;
  profileUrl?: string;
}

const avatarStyles: Record<AvatarColor, string> = {
  green: "text-green bg-[rgba(0,230,118,0.08)]",
  blue: "text-blue bg-[rgba(77,166,255,0.08)]",
  purple: "text-purple bg-[rgba(179,136,255,0.08)]",
  orange: "text-orange bg-[rgba(255,107,53,0.08)]",
  t2: "text-t2 bg-bg3",
};

export function BuilderCard({
  name,
  username,
  avatarInitials,
  avatarColor,
  lastCommitTime,
  shippedCount,
  momentumScore,
  momentumStatus,
  isVerified,
  stackTags,
  projects,
  profileUrl
}: BuilderCardProps) {
  const router = useRouter();
  const scoreColorClass = momentumScore >= 90 ? "text-green" 
                        : momentumScore >= 70 ? "text-blue" 
                        : momentumScore >= 50 ? "text-yellow" 
                        : "text-t2";
  
  const barBgClass = momentumScore >= 90 ? "bg-green" 
                   : momentumScore >= 70 ? "bg-blue" 
                   : momentumScore >= 50 ? "bg-yellow" 
                   : "bg-t2";

  return (
    <div 
      className="bg-bg2 border-[0.5px] border-border rounded-[10px] p-[14px] mb-[10px] cursor-pointer transition-colors hover:border-border2 group"
      onClick={() => { if (profileUrl) router.push(profileUrl); }}
    >
      <div className="flex gap-[10px] items-start">
        <div className={cn("w-[36px] h-[36px] rounded-full border-[0.5px] border-border shrink-0 flex items-center justify-center font-mono text-[11px] font-semibold", avatarStyles[avatarColor])}>
          {avatarInitials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="font-mono text-[12px] font-semibold text-t1 group-hover:underline decoration-border2 underline-offset-4">{username}</div>
            {isVerified && (
              <span className="text-[9px] font-mono px-1.5 py-[1px] rounded-[4px] border bg-[rgba(0,230,118,0.1)] border-[rgba(0,230,118,0.3)] text-green flex items-center shrink-0">
                ✓ Verified Builder
              </span>
            )}
          </div>
          <div className="text-[11px] text-t2 mt-[2px] whitespace-nowrap overflow-hidden text-ellipsis">
            {name} · last commit {lastCommitTime} · {shippedCount} shipped
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="flex items-baseline justify-end">
            <span className={cn("font-mono text-[16px] font-semibold", scoreColorClass)}>{momentumScore}</span>
            <span className="text-[10px] text-t2 font-mono">/100</span>
          </div>
          <div className="h-[3px] bg-bg4 rounded-[2px] mt-[4px] w-[60px] ml-auto">
            <div className={cn("h-[3px] rounded-[2px]", barBgClass)} style={{ width: `${momentumScore}%` }}></div>
          </div>
          <div className={cn("text-[9px] font-mono mt-[3px]", scoreColorClass)}>
            {momentumStatus}
          </div>
        </div>
      </div>
      <div className="flex gap-[4px] mt-[10px] flex-wrap">
        {stackTags}
      </div>
      <div className="mt-[10px] border-t-[0.5px] border-border pt-[10px] flex flex-col gap-[6px]">
        {projects}
      </div>
    </div>
  );
}
