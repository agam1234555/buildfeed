"use client";

import { useState } from "react";
import { ClaimModal } from "./ClaimBanner";
import { IconBrandGithub } from "@tabler/icons-react";
import { useRouter } from "next/navigation";

export function ClaimProfileButton({ username }: { username: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="mt-2 text-[10px] px-2.5 py-1 rounded-[4px] font-mono bg-bg3 text-t2 border-[0.5px] border-border hover:bg-bg4 hover:text-t1 transition-colors flex items-center gap-1.5"
      >
        <IconBrandGithub size={12} /> Is this you? Claim profile
      </button>

      <ClaimModal 
        isOpen={isOpen} 
        onClose={() => setIsOpen(false)} 
        defaultUsername={username}
        onSuccess={() => router.refresh()}
      />
    </>
  );
}
