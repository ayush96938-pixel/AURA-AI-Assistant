"use client";
import { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { Loader2, Zap } from "lucide-react";
import { Suspense } from "react";

function CallbackInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const token = searchParams.get("token");
    if (token) {
      api.setToken(token);
      api.getMe().then((user) => {
        localStorage.setItem("aura_user", JSON.stringify(user));
        router.push("/dashboard");
      }).catch(() => router.push("/login?error=auth_failed"));
    } else {
      router.push("/login?error=no_token");
    }
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-[#060B18] flex flex-col items-center justify-center gap-4">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
        <Zap className="w-8 h-8 text-white" />
      </div>
      <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      <p className="text-gray-400">Authenticating with Google...</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#060B18] flex items-center justify-center"><Loader2 className="w-8 h-8 text-blue-400 animate-spin" /></div>}>
      <CallbackInner />
    </Suspense>
  );
}
