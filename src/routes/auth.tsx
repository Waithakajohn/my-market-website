import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";

const safePath = (r: unknown) => (typeof r === "string" && r.startsWith("/") && !r.startsWith("//") ? r : undefined);

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => ({ redirect: safePath(s["redirect"]) }),
  head: () => ({
    meta: [
      { title: "Sign in — My Market" },
      { name: "description", content: "Sign in or create your My Market account." },
      { property: "og:title", content: "Sign in — My Market" },
      { property: "og:description", content: "Sign in or create your My Market account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(100),
  phone: z.string().trim().max(20),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
});

function GoogleG() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function AuthPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const { session, isAdmin, ready } = useAuth();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [f, setF] = useState({ full_name: "", phone: "", email: "", password: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (ready && session) navigate({ to: redirect ?? (isAdmin ? "/admin" : "/account"), replace: true });
  }, [ready, session, isAdmin, redirect, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr({}); setBusy(true);
    try {
      if (mode === "up") {
        const r = signUpSchema.safeParse(f);
        if (!r.success) { setErr(Object.fromEntries(r.error.issues.map((i) => [i.path[0] as string, i.message]))); return; }
        const { error } = await supabase.auth.signUp({
          email: r.data.email, password: r.data.password,
          options: { emailRedirectTo: window.location.origin, data: { full_name: r.data.full_name, phone: r.data.phone } },
        });
        if (error) throw error;
        setNotice("Check your email and click the link to confirm your account.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("If that email has an account, a reset link is on its way.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
        if (error) throw error;
      }
    } catch (e2) {
      toast.error(e2 instanceof Error ? e2.message : "Something went wrong");
    } finally { setBusy(false); }
  };

  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (r.error) toast.error(r.error.message ?? "Google sign-in failed");
  };

  const field = (k: keyof typeof f, placeholder: string, type = "text") => (
    <div>
      <Input type={type} placeholder={placeholder} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} required={k === "email" || (k === "password" && mode !== "forgot")} />
      {err[k] && <p className="mt-1 text-xs text-destructive">{err[k]}</p>}
    </div>
  );

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-20">
      <h1 className="text-3xl font-bold">{mode === "up" ? "Create your account" : mode === "forgot" ? "Reset password" : "Welcome back"}</h1>
      <p className="mt-2 text-muted-foreground">{mode === "up" ? "Track orders and check out faster." : "Sign in to your My Market account."}</p>
      {notice ? (
        <p className="mt-8 rounded-lg border border-border bg-card p-6">{notice}</p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-3 rounded-lg border border-border bg-card p-6">
          {mode === "up" && field("full_name", "Full name")}
          {mode === "up" && field("phone", "Phone (optional)")}
          {field("email", "Email", "email")}
          {mode !== "forgot" && field("password", "Password", "password")}
          <Button type="submit" variant="gold" className="w-full" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "up" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
          </Button>
          {mode !== "forgot" && (
            <>
              <div className="flex items-center gap-3 py-1 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
              <button type="button" onClick={google} className="flex h-10 w-full items-center justify-center gap-[10px] rounded-md border px-3 text-sm font-medium" style={{ background: "#FFFFFF", borderColor: "#747775", color: "#1F1F1F" }}>
                <GoogleG /> Continue with Google
              </button>
            </>
          )}
        </form>
      )}
      <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
        {mode === "in" ? (
          <>
            <button className="font-semibold text-accent hover:underline" onClick={() => { setMode("up"); setNotice(null); }}>Create an account</button>
            <button className="text-muted-foreground hover:underline" onClick={() => { setMode("forgot"); setNotice(null); }}>Forgot password?</button>
          </>
        ) : (
          <button className="font-semibold text-accent hover:underline" onClick={() => { setMode("in"); setNotice(null); }}>Back to sign in</button>
        )}
        <Link to="/" className="text-muted-foreground hover:underline">Back to shop</Link>
      </div>
    </div>
  );
}
