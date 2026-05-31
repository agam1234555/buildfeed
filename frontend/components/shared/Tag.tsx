import { cn } from "@/services/utils";

export type StackType = 'ts' | 'py' | 'rs' | 'go' | 're' | 'cp' | 'ai' | 'html' | 'node' | 'default' | string;

interface TagProps {
  type?: StackType;
  label: string;
  className?: string;
}

const tagStyles: Record<StackType, string> = {
  ts: "text-[#3178c6] bg-[rgba(49,120,198,0.1)] border-[rgba(49,120,198,0.25)]",
  py: "text-[#3572a5] bg-[rgba(53,114,165,0.1)] border-[rgba(53,114,165,0.25)]",
  rs: "text-[#dea584] bg-[rgba(222,165,132,0.1)] border-[rgba(222,165,132,0.25)]",
  go: "text-[#00add8] bg-[rgba(0,173,216,0.1)] border-[rgba(0,173,216,0.25)]",
  re: "text-[#61dafb] bg-[rgba(97,218,251,0.1)] border-[rgba(97,218,251,0.25)]",
  cp: "text-[#ff6b35] bg-[rgba(255,107,53,0.1)] border-[rgba(255,107,53,0.25)]",
  ai: "text-[#b388ff] bg-[rgba(179,136,255,0.1)] border-[rgba(179,136,255,0.25)]",
  html: "text-[#e34c26] bg-[rgba(227,76,38,0.1)] border-[rgba(227,76,38,0.25)]",
  node: "text-[#dea584] bg-[rgba(222,165,132,0.1)] border-[rgba(222,165,132,0.25)]",
  default: "text-[#888] bg-[#1a1a1a] border-[#2a2a2a]",
};

export function Tag({ type = 'default', label, className }: TagProps) {
  return (
    <span className={cn(
      "text-[10px] font-mono px-[7px] py-[2px] rounded-[4px] border-[0.5px]",
      tagStyles[type] || tagStyles['default'],
      className
    )}>
      {label}
    </span>
  );
}
