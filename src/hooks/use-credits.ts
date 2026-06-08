import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export type CreditsRow = {
  credits: number;
  plan_status: string;
  plan_renews_at: string | null;
};

export function useCredits() {
  const { user } = useAuth();
  const [row, setRow] = useState<CreditsRow | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    if (!user) { setRow(null); setLoading(false); return; }
    const { data } = await supabase
      .from("user_credits")
      .select("credits, plan_status, plan_renews_at")
      .eq("user_id", user.id)
      .maybeSingle();
    setRow(data ?? { credits: 0, plan_status: "free", plan_renews_at: null });
    setLoading(false);
  };

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [user?.id]);

  return { credits: row?.credits ?? 0, planStatus: row?.plan_status ?? "free", row, loading, refresh };
}

export function useIsAdmin() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) { setIsAdmin(false); setLoading(false); return; }
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle()
      .then(({ data }) => { setIsAdmin(!!data); setLoading(false); });
  }, [user?.id]);
  return { isAdmin, loading };
}
