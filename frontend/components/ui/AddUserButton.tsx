"use client";

import { API_BASE_URL } from "@/services/api";

export default function AddUserButton() {
  return (
    <a 
      href={`${API_BASE_URL}/auth/github`}
      className="w-full bg-green text-[#0a0a0a] text-[11px] font-bold font-mono py-1.5 rounded-md cursor-pointer text-center hover:opacity-90 transition-opacity block"
    >
      Add your GitHub profile
    </a>
  );
}
