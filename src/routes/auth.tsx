import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import icon from "@/assets/cadence-icon.png";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — Cadence" },
    { name: "description", content: "Sign in to your Cadence profile, buds, listening identity and song inbox." },
    { property: "og:title", content: "Sign in to Cadence" },
    { property: "og:description", content: "Take your music identity, library and buds with you." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    const result = mode === "signin"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/profile` } });
    setBusy(false);
    if (result.error) { setMessage(result.error.message); return; }
    if (mode === "signup" && !result.data.session) { setMessage("Check your email to confirm your Cadence account."); return; }
    void navigate({ to: "/profile" });
  };

  const google = async () => {
    setBusy(true); setMessage("");
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth-callback` });
    if (result.error) { setMessage(result.error.message); setBusy(false); return; }
    if (!result.redirected) void navigate({ to: "/profile" });
  };

  return <main className="mx-auto min-h-screen w-full max-w-6xl px-6 pb-10 pt-[max(2rem,env(safe-area-inset-top))] md:px-10 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(24rem,1.1fr)] lg:items-center lg:gap-20">
    <div className="lg:self-start">
    <div className="flex items-center gap-2.5"><img src={icon} alt="" className="size-9 rounded-lg" /><span className="text-[15px] font-semibold">Cadence</span></div>
    <div className="mt-16 max-w-lg lg:mt-40"><p className="eyebrow">Your music identity</p><h1 className="mt-2 text-[42px] leading-tight md:text-[52px]">{mode === "signin" ? "Welcome back." : "Start with your account."}</h1><p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{mode==="signin"?"Your buds, music taste and listening history are waiting.":"Create the secure account first. You’ll claim your username and build your music profile next."}</p></div>
    </div><div className="mx-auto mt-10 w-full max-w-md lg:mt-0">
    <div className="grid grid-cols-2 rounded-lg border border-hairline bg-surface p-1"><Button type="button" variant={mode==="signin"?"default":"ghost"} onClick={()=>{setMode("signin");setMessage("");}}>Sign in</Button><Button type="button" variant={mode==="signup"?"default":"ghost"} onClick={()=>{setMode("signup");setMessage("");}}>New account</Button></div>
    <Button variant="outline" className="mt-8 h-12 w-full" onClick={google} disabled={busy}>Continue with Google</Button>
    <div className="my-6 flex items-center gap-3 text-[11px] uppercase text-muted-foreground"><span className="h-px flex-1 bg-hairline" />or email<span className="h-px flex-1 bg-hairline" /></div>
    <form onSubmit={submit} className="space-y-4">
      <label className="block"><span className="eyebrow">Email</span><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-hairline bg-surface px-4 py-3.5 outline-none focus:border-primary/60" /></label>
      <label className="block"><span className="eyebrow">Password</span><span className="relative mt-2 block"><input required minLength={8} type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-hairline bg-surface px-4 py-3.5 pr-12 outline-none focus:border-primary/60" /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-1 top-1 grid size-11 place-items-center text-muted-foreground">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></span></label>
      {message ? <p className="text-[13px] text-primary">{message}</p> : null}
      <Button className="h-12 w-full gap-2" disabled={busy}>{busy ? "Please wait" : mode === "signin" ? "Sign in" : "Create account"}<ArrowRight className="size-4" /></Button>
    </form>
    <div className="mt-5 flex items-center justify-between text-[13px]"><button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }} className="text-primary">{mode === "signin" ? "Create an account" : "I already have an account"}</button>{mode === "signin" ? <button onClick={() => void navigate({ to: "/forgot-password" })} className="text-muted-foreground">Forgot password</button> : null}</div></div>
  </main>;
}