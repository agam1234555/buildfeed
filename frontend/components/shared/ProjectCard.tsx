import { IconExternalLink, IconBrandGithub } from "@tabler/icons-react";
import { cn } from "@/services/utils";

export type ProjectStatus = 'active' | 'wip' | 'shipped' | 'abandoned';

interface ProjectCardProps {
  name: string;
  description: string;
  status: ProjectStatus;
  demoUrl?: string;
  githubUrl?: string;
  tags?: React.ReactNode;
  meta?: React.ReactNode;
  isCompact?: boolean;
}

const statusStyles = {
  active: "bg-[rgba(0,230,118,0.1)] text-green border-[rgba(0,230,118,0.2)]",
  wip: "bg-[rgba(255,107,53,0.1)] text-orange border-[rgba(255,107,53,0.2)]",
  shipped: "bg-[rgba(77,166,255,0.1)] text-blue border-[rgba(77,166,255,0.2)]",
  abandoned: "bg-[rgba(136,135,128,0.1)] text-t2 border-[rgba(136,135,128,0.2)]",
};

export function ProjectCard({
  name,
  description,
  status,
  demoUrl,
  githubUrl,
  tags,
  meta,
  isCompact = true
}: ProjectCardProps) {
  if (isCompact) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className={cn("text-[9px] font-mono px-[6px] py-[1px] rounded-[3px] border-[0.5px]", statusStyles[status])}>
          {status}
        </span>
        <span className="font-mono text-[11px] text-t1 flex-1">{name}</span>
        <span className="text-[11px] text-t2 flex-[2] whitespace-nowrap overflow-hidden text-ellipsis">
          {description}
        </span>
        <div className="flex gap-2 shrink-0">
          {demoUrl && (
            <a href={demoUrl.startsWith('http') ? demoUrl : `https://${demoUrl}`} target="_blank" rel="noopener noreferrer" className="text-t3 hover:text-t1 transition-colors">
              <IconExternalLink size={14} />
            </a>
          )}
          {githubUrl && (
            <a href={githubUrl.startsWith('http') ? githubUrl : `https://${githubUrl}`} target="_blank" rel="noopener noreferrer" className="text-t3 hover:text-t1 transition-colors">
              <IconBrandGithub size={14} />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-bg2 border-[0.5px] border-border rounded-lg p-3 mb-2", status === 'abandoned' && "opacity-50")}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-[7px] mb-[3px]">
            <span className={cn("text-[9px] font-mono px-[7px] py-[2px] rounded-[3px] border-[0.5px]", statusStyles[status])}>
              {status}
            </span>
            <div className="font-mono text-[13px] font-semibold">{name}</div>
          </div>
          <div className="text-[11px] text-t2 mt-[3px] leading-relaxed">
            {description}
          </div>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {demoUrl && (
             <a href={demoUrl.startsWith('http') ? demoUrl : `https://${demoUrl}`} target="_blank" rel="noopener noreferrer" className="text-[10px] bg-transparent border-[0.5px] border-border2 text-t2 px-[7px] py-[3px] rounded-[5px] cursor-pointer flex items-center gap-1 hover:text-t1 transition-colors">
               <IconExternalLink size={12} />
               demo
             </a>
          )}
          {githubUrl && (
             <a href={githubUrl.startsWith('http') ? githubUrl : `https://${githubUrl}`} target="_blank" rel="noopener noreferrer" className="text-[10px] bg-transparent border-[0.5px] border-border2 text-t2 px-[7px] py-[3px] rounded-[5px] cursor-pointer flex items-center hover:text-t1 transition-colors">
               <IconBrandGithub size={12} />
             </a>
          )}
        </div>
      </div>
      {tags && <div className="flex gap-[5px] flex-wrap mb-1.5">{tags}</div>}
      {meta && <div className="flex gap-2.5 mt-2">{meta}</div>}
    </div>
  );
}
