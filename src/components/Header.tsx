import { Link, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useCredits, useIsAdmin } from "@/hooks/use-credits";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LogOut, History, Globe, Zap, ShieldCheck } from "lucide-react";
import logoAsset from "@/assets/logo.png.asset.json";
import { useLanguage, type Language } from "@/hooks/use-language";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const LANGUAGES: { code: Language; label: string; flag: string }[] = [
  { code: "pt", label: "Português (BR)", flag: "🇧🇷" },
  { code: "en", label: "English", flag: "🇺🇸" },
  { code: "es", label: "Español", flag: "🇪🇸" },
];

export function Header() {
  const { user } = useAuth();
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { credits, planStatus } = useCredits();
  const { isAdmin } = useIsAdmin();

  const logout = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/auth" });
  };

  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/60 border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <div className="size-9 rounded-xl gradient-primary grid place-items-center glow">
            <Sparkles className="size-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Viral<span className="gradient-text">Raiox</span>
          </span>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {user && (
            <Link to="/vendas" className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold hover:bg-primary/25 transition">
              <Zap className="size-3.5" /> {credits} {credits === 1 ? "crédito" : "créditos"}
            </Link>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2">
                <Globe className="size-4" />
                <span className="hidden sm:inline">{current.flag}</span>
                <span>{current.code.toUpperCase()}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {LANGUAGES.map((l) => (
                <DropdownMenuItem
                  key={l.code}
                  onClick={() => setLanguage(l.code)}
                  className={l.code === language ? "font-semibold" : ""}
                >
                  <span className="mr-2">{l.flag}</span> {l.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {user ? (
            <>
              {isAdmin && (
                <Link to="/admin/credits" className="hidden sm:inline-flex">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <ShieldCheck className="size-4" /> Admin
                  </Button>
                </Link>
              )}
              <Link to="/history" className="hidden sm:inline-flex">
                <Button variant="ghost" size="sm" className="gap-2">
                  <History className="size-4" /> {t("navHistory")}
                </Button>
              </Link>
              {planStatus !== "active" && (
                <Link to="/vendas">
                  <Button size="sm" className="gradient-primary text-white border-0 hidden sm:inline-flex">
                    Assinar
                  </Button>
                </Link>
              )}
              <Button variant="ghost" size="sm" onClick={logout} className="gap-2">
                <LogOut className="size-4" /> <span className="hidden sm:inline">{t("navLogout")}</span>
              </Button>
            </>
          ) : (
            <>
              <Link to="/vendas" className="hidden sm:inline-flex">
                <Button variant="ghost" size="sm">Planos</Button>
              </Link>
              <Link to="/auth">
                <Button size="sm" className="gradient-primary text-white border-0">{t("navLogin")}</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
