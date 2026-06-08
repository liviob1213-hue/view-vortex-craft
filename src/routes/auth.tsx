import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Entrar — ViralRaiox" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/" });
  }, [loading, user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success(t("authCreated"));
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/" });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("authFail"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 grid place-items-center px-6 py-16">
        <div className="w-full max-w-md bg-card/70 backdrop-blur border border-border rounded-2xl p-8 card-shadow">
          <div className="text-center mb-6">
            <div className="size-12 rounded-2xl gradient-primary grid place-items-center mx-auto mb-4 glow">
              <Sparkles className="size-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold">
              {mode === "login" ? t("authTitleLogin") : t("authTitleSignup")}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {t("authSubtitle")}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="bg-background/60 mt-1.5" />
            </div>
            <div>
              <Label htmlFor="password">{t("password")}</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="bg-background/60 mt-1.5" />
            </div>
            <Button type="submit" disabled={busy} className="w-full h-11 gradient-primary text-white border-0 font-semibold">
              {busy ? <Loader2 className="size-4 animate-spin" /> : mode === "login" ? t("navLogin") : t("createAccount")}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            {mode === "login" ? t("noAccount") : t("hasAccount")}{" "}
            <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="text-primary hover:underline">
              {mode === "login" ? t("createAccount") : t("navLogin")}
            </button>
          </p>
          <p className="text-center text-xs text-muted-foreground mt-4">
            <Link to="/" className="hover:text-foreground">{t("back")}</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
