import { Link, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sparkles, LogOut, History } from "lucide-react";

export function Header() {
  const { user } = useAuth();
  const router = useRouter();

  const logout = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/auth" });
  };

  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/60 border-b border-border">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="size-9 rounded-xl gradient-primary grid place-items-center glow">
            <Sparkles className="size-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Viral<span className="gradient-text">Raiox</span>
          </span>
        </Link>
        {user ? (
          <div className="flex items-center gap-2">
            <Link to="/history">
              <Button variant="ghost" size="sm" className="gap-2">
                <History className="size-4" /> Histórico
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={logout} className="gap-2">
              <LogOut className="size-4" /> Sair
            </Button>
          </div>
        ) : (
          <Link to="/auth">
            <Button size="sm" className="gradient-primary text-white border-0">Entrar</Button>
          </Link>
        )}
      </div>
    </header>
  );
}
