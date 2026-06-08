import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useIsAdmin } from "@/hooks/use-credits";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShieldCheck, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/credits")({
  head: () => ({ meta: [{ title: "Admin — Créditos" }] }),
  component: AdminCreditsPage,
});

function AdminCreditsPage() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: roleLoading } = useIsAdmin();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState<number>(1);
  const [planStatus, setPlanStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) navigate({ to: "/auth" });
  }, [user, authLoading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-credits", {
        body: { email: email.trim(), amount: Number(amount), plan_status: planStatus || null },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      const result = data?.result;
      if (result && result.ok === false) {
        toast.error(result.error === "user_not_found" ? "Usuário não encontrado pelo email." : String(result.error));
      } else {
        toast.success(`Créditos atualizados para ${email}.`);
        setEmail(""); setAmount(1); setPlanStatus("");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar créditos.");
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || roleLoading) {
    return (
      <div className="min-h-screen"><Header />
        <div className="grid place-items-center py-32"><Loader2 className="size-8 animate-spin text-primary" /></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen"><Header />
        <main className="max-w-md mx-auto px-6 py-20 text-center">
          <h1 className="text-2xl font-bold mb-3">Acesso restrito</h1>
          <p className="text-muted-foreground mb-6">Esta área é apenas para administradores.</p>
          <Link to="/" className="text-primary underline">Voltar para o início</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Voltar
        </Link>
        <div className="p-8 rounded-2xl bg-card border border-border card-shadow">
          <div className="flex items-center gap-3 mb-6">
            <div className="size-10 rounded-xl gradient-primary grid place-items-center glow">
              <ShieldCheck className="size-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Adicionar créditos</h1>
              <p className="text-sm text-muted-foreground">Informe o email do usuário e a quantidade.</p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email do usuário</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="amount">Quantidade de créditos</Label>
              <Input id="amount" type="number" step="1" required value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="mt-1.5" />
              <p className="text-xs text-muted-foreground mt-1">Use número negativo para descontar.</p>
            </div>
            <div>
              <Label htmlFor="plan">Status do plano (opcional)</Label>
              <select id="plan" value={planStatus} onChange={(e) => setPlanStatus(e.target.value)}
                className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm">
                <option value="">Não alterar</option>
                <option value="active">active (acesso pago)</option>
                <option value="free">free (gratuito)</option>
                <option value="expired">expired (acesso bloqueado)</option>
                <option value="cancelled">cancelled</option>
              </select>
            </div>
            <Button type="submit" disabled={busy} className="w-full h-11 gradient-primary text-white border-0 font-semibold">
              {busy ? <><Loader2 className="size-4 animate-spin mr-2" /> Aplicando…</> : "Aplicar"}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
