import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth-callback")({
  head: () => ({ meta: [
    { title: "Finishing sign in — Cadence" }, { name: "description", content: "Completing your secure Cadence sign in." },
    { property: "og:title", content: "Cadence account" }, { property: "og:description", content: "Completing your Cadence sign in." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AuthCallback,
});
function AuthCallback() { const navigate = useNavigate(); useEffect(() => { let stopped=false; const finish=async()=>{ const { data }=await supabase.auth.getSession(); if(!stopped) void navigate({ to: data.session ? "/profile" : "/auth", replace:true }); }; void finish(); return()=>{stopped=true;}; },[navigate]); return <main className="grid min-h-screen place-items-center"><p className="text-[14px] text-muted-foreground">Finishing sign in…</p></main>; }