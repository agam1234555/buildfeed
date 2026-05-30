"use client";

import Link from "next/link";
import { IconBrandGithub } from "@tabler/icons-react";
import { useAuth } from "@/lib/useAuth";
import { API_BASE_URL } from "@/services/api";
import { LogOut } from "lucide-react";
import { getMomentumColor } from "@/lib/utils";
import { useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

export function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState(searchParams?.get("search") || "");
  const { user, loading, logout } = useAuth();

  return (
    <div className="bg-bg border-[0.5px] border-border rounded-xl overflow-hidden max-w-[1200px] w-full mx-auto mt-8 flex flex-col shadow-2xl">
      <div className="bg-bg2 border-b-[0.5px] border-border px-4 h-11 flex items-center gap-4 shrink-0">
        <Link href="/" className="font-mono text-sm font-semibold text-t1 tracking-tight">
          Build<span className="text-green">Feed</span>
        </Link>
        <Link href="/" className="text-xs text-t1 bg-bg3 px-2 py-1 rounded-md">
          Feed
        </Link>
        <Link href="/discover" className="text-xs text-t2 hover:text-t1 px-2 py-1 rounded-md transition-colors">
          Discover
        </Link>
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            const base = pathname === '/feed' ? '/feed' : '/';
            router.push(searchQuery ? `${base}?search=${encodeURIComponent(searchQuery)}` : base);
          }}
          className="flex-1 max-w-[220px] hidden sm:block"
        >
          <input
            className="w-full bg-bg3 border-[0.5px] border-border rounded-md px-2.5 py-1 text-xs text-t2 font-mono outline-none focus:border-border2 focus:text-t1 transition-colors placeholder:text-t3"
            placeholder="search builders..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
        <div className="ml-auto flex items-center gap-2">
          {!loading && user ? (
            <div className="flex items-center gap-2">
              <Link href={`/profile/${user.github_username}`} className="text-[11px] bg-bg3 border-[0.5px] border-border2 text-t1 px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1.5 hover:bg-bg4 transition-colors">
                <div 
                  className="w-3.5 h-3.5 rounded-full border flex items-center justify-center font-bold text-[8px] uppercase"
                  style={{
                    color:       getMomentumColor(user.momentum_score),
                    background:  `${getMomentumColor(user.momentum_score)}15`,
                    borderColor: `${getMomentumColor(user.momentum_score)}40`,
                  }}
                >
                  {user.github_username.substring(0, 2)}
                </div>
                {user.github_username}
              </Link>
              <button onClick={logout} className="text-t2 hover:text-t1 py-1 px-1.5 text-[10px]" title="Logout">
                <LogOut size={11} />
              </button>
            </div>
          ) : !loading ? (
            <a 
              href={`${API_BASE_URL}/auth/github`}
              className="text-[11px] bg-bg3 border-[0.5px] border-border2 text-t1 px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1.5 hover:bg-bg4 transition-colors"
            >
              <IconBrandGithub size={14} />
              <span className="hidden sm:inline">Login with GitHub</span>
              <span className="sm:hidden">Login</span>
            </a>
          ) : null}
        </div>
      </div>
      <div className="flex-1 flex flex-col min-h-0">
        {children}
      </div>


    </div>
  );
}
