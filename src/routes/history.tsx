import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Header } from "@/components/Header";
import { Loader2, ArrowLeft, Inbox } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Histórico — ViralRaiox" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, locale } = useLanguage();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    (async () => {
      const { data } = await supabase
        .from("analyses")
        .select("id, input_url, platform, status, created_at, analysis_result, nota_viral")
        .order("created_at", { ascending: false })
        .limit(50);
      setRows(data ?? []);
      setLoading(false);
    })();
  }, [user, authLoading, navigate]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> {t("newAnalysis")}
        </Link>
        <h1 className="text-3xl font-bold mb-6">{t("historyTitle")}</h1>
        {loading ? (
          <div className="grid place-items-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>
        ) : rows.length === 0 ? (
          <div className="p-12 rounded-2xl bg-card border border-border text-center">
            <Inbox className="size-10 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">{t("noAnalyses")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <Link
                key={r.id}
                to="/analysis/$id"
                params={{ id: r.id }}
                className="block p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition card-shadow"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                      {r.platform || "?"} · {new Date(r.created_at).toLocaleString(locale)}
                    </div>
                    <div className="truncate text-sm">{r.input_url}</div>
                  </div>
                  {(r?.nota_viral ?? r?.analysis_result?.nota_viral) != null && (
                    <div className="shrink-0 px-3 py-1.5 rounded-full gradient-primary text-white text-sm font-bold">
                      {r?.nota_viral ?? r?.analysis_result?.nota_viral}
                    </div>
                  )}
                  {r.status !== "done" && (
                    <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">{r.status}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
