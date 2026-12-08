import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/auth")({ head: () => pageHead({ title: "Staff Sign In | BrainboxPress", description: "Secure sign-in for approved BrainboxPress administrators and experts.", path: "/auth" }), component: AuthPage });

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

function AuthPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => { if (data.user) void navigate({ to: "/admin" }); }); }, [navigate]);
  const signIn = async (provider: "google" | "lovable") => {
    setLoading(true); setError("");
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) setError("Sign-in could not be completed. Please try again or contact the administrator.");
    if (!result.error && !result.redirected) await navigate({ to: "/admin" });
    setLoading(false);
  };
  return <main id="main" className="paper flex min-h-screen items-center justify-center px-5 py-16"><div className="w-full max-w-md border-t-4 border-gold bg-card p-8 shadow-editorial sm:p-10"><p className="eyebrow text-gold-deep">BrainboxPress Staff</p><h1 className="mt-4 text-4xl text-navy">Sign in to the staff workspace</h1><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Only approved administrator and expert accounts can access enquiries, messages and content management.</p><div className="mt-8 grid gap-3"><Button type="button" variant="outline" size="xl" disabled={loading} onClick={() => signIn("lovable")}><LovableMark className="h-[18px] w-[18px]" />Continue with Lovable</Button><Button type="button" variant="outline" size="xl" disabled={loading} onClick={() => signIn("google")} className="border-[#747775] bg-white text-[#1F1F1F] hover:bg-[#F2F2F2]"><GoogleMark />Continue with Google</Button></div>{error && <p role="alert" className="mt-5 text-sm text-destructive">{error}</p>}</div></main>;
}
