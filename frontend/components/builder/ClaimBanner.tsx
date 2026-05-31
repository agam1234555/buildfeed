"use client";

import { useState } from "react";
import { claimProfile } from "@/services/api";
import { IconBrandGithub, IconMail, IconCheck, IconX, IconLoader2 } from "@tabler/icons-react";

interface ClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultUsername?: string;
  onSuccess?: () => void;
}

export function ClaimModal({ isOpen, onClose, defaultUsername = "", onSuccess }: ClaimModalProps) {
  const [username, setUsername] = useState(defaultUsername);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email) return;

    setStatus("loading");
    setErrorMessage("");

    try {
      await claimProfile(username, email);
      
      // Simulate session creation
      localStorage.setItem("buildfeed_user", username);

      setStatus("success");
      if (onSuccess) onSuccess();
      setTimeout(() => {
        onClose();
        setStatus("idle");
        setUsername("");
        setEmail("");
      }, 2000);
    } catch (err: any) {
      setStatus("error");
      setErrorMessage(err.message || "An error occurred");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-bg border-[0.5px] border-border rounded-xl w-full max-w-md overflow-hidden shadow-2xl relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-t3 hover:text-t1 transition-colors"
        >
          <IconX size={18} />
        </button>

        <div className="p-6 border-b-[0.5px] border-border bg-bg2">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-[rgba(0,230,118,0.1)] border-[0.5px] border-green/30 flex items-center justify-center text-green">
              <IconBrandGithub size={20} />
            </div>
            <div>
              <h2 className="font-mono text-lg font-bold text-t1">Claim Profile</h2>
              <p className="text-xs text-t2 font-mono mt-0.5">Verify your engineering identity.</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {status === "success" ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="w-16 h-16 rounded-full bg-green/10 flex items-center justify-center text-green mb-4">
                <IconCheck size={32} />
              </div>
              <div className="font-mono text-lg font-bold text-green">Profile Verified!</div>
              <div className="text-xs text-t2 font-mono mt-2">Welcome to BuildFeed.</div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-mono font-semibold text-t2 mb-1.5">GitHub Username</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-t3">
                    <IconBrandGithub size={16} />
                  </div>
                  <input 
                    type="text" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 bg-bg2 border-[0.5px] border-border rounded-md text-sm font-mono text-t1 placeholder-t3 focus:outline-none focus:border-green/50 transition-colors"
                    placeholder="e.g. torvalds"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-t2 mb-1.5">Personal Email</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-t3">
                    <IconMail size={16} />
                  </div>
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 bg-bg2 border-[0.5px] border-border rounded-md text-sm font-mono text-t1 placeholder-t3 focus:outline-none focus:border-green/50 transition-colors"
                    placeholder="Associated university email"
                    required
                  />
                </div>
              </div>

              {status === "error" && (
                <div className="text-xs font-mono text-orange bg-orange/10 border-[0.5px] border-orange/20 rounded p-2.5">
                  {errorMessage}
                </div>
              )}

              <div className="pt-2">
                <button 
                  type="submit" 
                  disabled={status === "loading"}
                  className="w-full flex items-center justify-center gap-2 bg-t1 hover:bg-white text-bg font-mono font-bold text-sm py-2.5 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {status === "loading" ? (
                    <><IconLoader2 size={16} className="animate-spin" /> Verifying...</>
                  ) : (
                    "Verify Identity"
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
