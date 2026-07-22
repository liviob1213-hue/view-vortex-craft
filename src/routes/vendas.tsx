import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useCallback } from "react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Sparkles, Check, Zap, Flame, Brain, Megaphone, Film, Users, Target, Gauge, Wand2, ShieldCheck, Clock, ArrowRight, MessageCircle, Coins } from "lucide-react";

/* ── Scroll Reveal helpers ──────────────────────── */
function useRevealRef() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Mark stagger container
    el.classList.add("scroll-reveal-stagger");

    // Mark each direct child card
    const cards = Array.from(el.children) as HTMLElement[];
    cards.forEach((c) => c.classList.add("scroll-reveal"));

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          cards.forEach((c) => c.classList.add("scroll-reveal--visible"));
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

/** Wraps a single standalone card/section that should reveal on scroll */
function RevealOnScroll({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.add("scroll-reveal");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("scroll-reveal--visible");
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}

/** Wraps a grid of cards that stagger-reveal on scroll */
function RevealGrid({ children, className = "grid sm:grid-cols-3 gap-4" }: { children: React.ReactNode; className?: string }) {
  const ref = useRevealRef();
  return <div ref={ref} className={className}>{children}</div>;
}

const KIWIFY_ANNUAL_URL = "https://pay.kiwify.com.br/l7YOdII";
const KIWIFY_PACK_5_URL = "https://pay.kiwify.com.br/4MB5oFc";
const KIWIFY_PACK_10_URL = "https://pay.kiwify.com.br/4A6h3rq";

export const Route = createFileRoute("/vendas")({
  head: () => ({
    meta: [
      { title: "ViralRaiox — Descubra a fórmula viral de qualquer vídeo do TikTok" },
      { name: "description", content: "Cadastro grátis com 1 crédito. Acesso anual único por R$29,90 (5 créditos) + pacotes de recarga." },
      { property: "og:title", content: "ViralRaiox — A fábrica de vídeos virais com IA" },
      { property: "og:description", content: "Descubra exatamente por que um vídeo viralizou e gere novos roteiros prontos para gravar em segundos." },
    ],
  }),
  component: SalesPage,
});

function FreeCTA({ children = "Criar conta grátis (1 crédito)", size = "lg" as "lg" | "default" }: { children?: React.ReactNode; size?: "lg" | "default" }) {
  return (
    <Link to="/auth" className="inline-block w-full sm:w-auto">
      <Button size={size} className="w-full sm:w-auto h-14 px-8 text-base font-bold gradient-primary text-white border-0 glow hover:opacity-90">
        <Sparkles className="size-5 mr-2" /> {children}
      </Button>
    </Link>
  );
}

function PayCTA({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block w-full">
      <Button className="w-full h-12 text-base font-bold gradient-primary text-white border-0 glow hover:opacity-90">
        <Zap className="size-5 mr-2" /> {children}
      </Button>
    </a>
  );
}

function SalesPage() {
  return (
    <div className="min-h-screen">
      <Header />

      {/* HERO */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card border border-border text-xs text-muted-foreground mb-6">
          <Sparkles className="size-3 text-primary" /> A IA que faz a engenharia reversa de qualquer viral — <b>1 crédito grátis no cadastro</b>
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-5 leading-[1.05]">
          Pare de chutar.<br />
          Descubra <span className="gradient-text">por que um vídeo viralizou</span><br className="hidden sm:block" />
          e copie a fórmula em segundos.
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Cole o link de qualquer TikTok viral. Em menos de 1 minuto você recebe o raio-x completo do vídeo + roteiro pronto para gravar.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <FreeCTA />
          <a href="#planos" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            ou veja os planos e pacotes de créditos <ArrowRight className="size-4" />
          </a>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> 1 crédito grátis no cadastro</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Sem cartão para testar</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Pagamento único (sem mensalidade)</span>
        </div>
      </section>

      {/* PROBLEMA */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Você posta, posta, posta… e nada viraliza.</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Enquanto isso, criadores menos experientes estouram milhões de views copiando estruturas que funcionam. O segredo nunca foi sorte — é <b className="text-foreground">engenharia de conteúdo</b>.</p>
        </div>
        <RevealGrid>
          {[
            { icon: <Clock className="size-5" />, t: "Horas analisando virais", d: "Tentando entender o que fez aquele vídeo bombar — e ainda assim sem clareza." },
            { icon: <Brain className="size-5" />, t: "Sem ideia do que postar", d: "Você abre o app, fica olhando a tela e fecha sem gravar nada." },
            { icon: <Flame className="size-5" />, t: "Vídeos com 200 views", d: "Você sabe que o conteúdo é bom, mas o hook está errado e ninguém para." },
          ].map((b, i) => (
            <div key={i} className="p-5 rounded-2xl bg-card border border-border">
              <div className="text-primary mb-2">{b.icon}</div>
              <h3 className="font-semibold mb-1">{b.t}</h3>
              <p className="text-sm text-muted-foreground">{b.d}</p>
            </div>
          ))}
        </RevealGrid>
      </section>

      {/* SOLUÇÃO / FEATURES */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold mb-4">A SOLUÇÃO</div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">A IA dissecando o viral para você</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">O ViralRaiox abre o vídeo, transcreve, analisa os gatilhos psicológicos e devolve um relatório completo — mais um novo modelo pronto para você gravar.</p>
        </div>

        <RevealGrid className="grid md:grid-cols-2 gap-4">
          {[
            { i: <Flame />, t: "Hook decifrado", d: "Descubra exatamente o que prendeu o espectador nos primeiros 3 segundos." },
            { i: <Brain />, t: "Gatilhos psicológicos", d: "Curiosidade, controvérsia, prova social, contraste — a IA aponta cada um." },
            { i: <Megaphone />, t: "CTA identificado", d: "Veja a chamada para ação que converteu views em comentários e shares." },
            { i: <Film />, t: "Roteiro completo", d: "Estrutura narrativa bloco a bloco com tempo aproximado de cada parte." },
            { i: <Users />, t: "Público-alvo (ICP)", d: "Quem é exatamente a pessoa que parou para assistir e por quê." },
            { i: <Target />, t: "Nota viral 0-100", d: "Score baseado em engajamento real (likes + comentários + shares / views)." },
            { i: <Gauge />, t: "Ritmo e retenção", d: "Análise de pacing — por que o vídeo segura até o fim." },
            { i: <Wand2 />, t: "Prompt pronto para Veo3/Sora/Kling", d: "Prompt ultra-realista 8K + modo Make Viral (1 uso por crédito cada)." },
          ].map((f, i) => (
            <div key={i} className="p-5 rounded-2xl bg-card border border-border card-shadow flex gap-4">
              <div className="size-10 shrink-0 rounded-xl gradient-primary grid place-items-center text-white">{f.i}</div>
              <div>
                <h3 className="font-semibold mb-1">{f.t}</h3>
                <p className="text-sm text-muted-foreground">{f.d}</p>
              </div>
            </div>
          ))}
        </RevealGrid>

        <div className="mt-12 text-center"><FreeCTA /></div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Em 3 passos você tem seu próximo viral</h2>
        </div>
        <RevealGrid>
          {[
            { n: "1", t: "Cole o link", d: "Qualquer TikTok que esteja viralizando, do Brasil ou da gringa." },
            { n: "2", t: "Receba o raio-x", d: "Hook, roteiro, gatilhos, nota viral e tudo que fez o vídeo bombar." },
            { n: "3", t: "Gere o modelo + prompt", d: "Roteiro novo com a fórmula vencedora + prompt de vídeo para IA." },
          ].map((s) => (
            <div key={s.n} className="p-6 rounded-2xl bg-card border border-border text-center card-shadow">
              <div className="size-12 mx-auto rounded-full gradient-primary text-white grid place-items-center font-bold text-lg mb-3 glow">{s.n}</div>
              <h3 className="font-semibold mb-1">{s.t}</h3>
              <p className="text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </RevealGrid>
      </section>

      {/* PRICING */}
      <section id="planos" className="max-w-5xl mx-auto px-4 sm:px-6 py-16 scroll-mt-24">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold mb-4">ACESSO ANUAL</div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Pague uma vez. Use o ano inteiro.</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Um único pagamento libera a ferramenta por 12 meses. Se os créditos acabarem, você recarrega com um pacote — sem mensalidade, sem assinatura.</p>
        </div>

        {/* Plano anual único */}
        <RevealOnScroll className="max-w-xl mx-auto p-8 rounded-3xl bg-gradient-to-b from-card to-background border-2 border-primary card-shadow relative overflow-hidden mb-10">
          <div className="absolute -top-6 right-6 size-32 rounded-full gradient-primary opacity-20 blur-3xl pointer-events-none" />
          <div className="absolute top-4 right-4 px-3 py-1 rounded-full gradient-primary text-white text-xs font-bold glow">ACESSO ANUAL</div>
          <div className="relative">
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-sm uppercase tracking-widest text-primary font-semibold">Acesso à ferramenta</span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-5xl font-bold">R$ 29,90</span>
              <span className="text-muted-foreground">/ano · pagamento único</span>
            </div>
            <p className="text-xs text-muted-foreground mb-6">Sem cobrança recorrente. Renovação apenas manual.</p>
            <ul className="space-y-3 mb-8">
              {[
                "5 créditos inclusos ao assinar",
                "Cada crédito = 1 análise completa de vídeo",
                "1 uso do gerador Make Viral por crédito",
                "1 uso do gerador de modelo de vídeo por crédito",
                "Acesso à ferramenta por 12 meses",
                "Recarregue com pacotes de crédito quando quiser",
                "Suporte por WhatsApp",
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm">
                  <Check className="size-5 text-primary shrink-0 mt-0.5" /> <span>{b}</span>
                </li>
              ))}
            </ul>
            <PayCTA href={KIWIFY_ANNUAL_URL}>Assinar acesso anual — R$29,90</PayCTA>
            <p className="text-xs text-muted-foreground mt-4 inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" /> Pagamento 100% seguro via Kiwify
            </p>
          </div>
        </RevealOnScroll>

        {/* PACOTES DE CRÉDITO */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/15 text-orange-500 text-xs font-semibold mb-3">
            <Coins className="size-3" /> RECARGA DE CRÉDITOS
          </div>
          <h3 className="text-2xl sm:text-3xl font-bold mb-2">Créditos acabaram? Recarregue.</h3>
          <p className="text-muted-foreground text-sm">Os créditos são somados automaticamente na sua conta pelo e-mail da compra.</p>
        </div>

        <RevealGrid className="grid sm:grid-cols-2 gap-4">
          <div className="p-6 rounded-2xl bg-card border border-border card-shadow">
            <div className="flex items-center gap-2 mb-2">
              <Coins className="size-5 text-primary" />
              <span className="text-sm uppercase tracking-widest text-muted-foreground font-semibold">Pacote 5 créditos</span>
            </div>
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-4xl font-bold">R$ 11,97</span>
              <span className="text-muted-foreground text-sm">à vista</span>
            </div>
            <p className="text-sm text-muted-foreground mb-5">+5 créditos adicionados na sua conta.</p>
            <PayCTA href={KIWIFY_PACK_5_URL}>Comprar 5 créditos</PayCTA>
          </div>
          <div className="p-6 rounded-2xl bg-card border-2 border-primary/50 card-shadow relative">
            <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">MELHOR CUSTO</div>
            <div className="flex items-center gap-2 mb-2">
              <Coins className="size-5 text-primary" />
              <span className="text-sm uppercase tracking-widest text-primary font-semibold">Pacote 10 créditos</span>
            </div>
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-4xl font-bold">R$ 20,94</span>
              <span className="text-muted-foreground text-sm">à vista</span>
            </div>
            <p className="text-sm text-muted-foreground mb-5">+10 créditos adicionados na sua conta.</p>
            <PayCTA href={KIWIFY_PACK_10_URL}>Comprar 10 créditos</PayCTA>
          </div>
        </RevealGrid>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Importante: use o mesmo e-mail do seu cadastro no ViralRaiox ao pagar na Kiwify. Os créditos são creditados automaticamente após a confirmação do pagamento.
        </p>

        <p className="text-center text-sm text-muted-foreground mt-8">
          Ainda não tem conta? <Link to="/auth" className="text-primary underline">Crie sua conta grátis</Link> e ganhe 1 crédito para testar antes.
        </p>
      </section>


      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-10">Perguntas frequentes</h2>
        <RevealGrid className="space-y-3">
          {[
            { q: "Como funcionam os créditos?", a: "Cada crédito permite 1 análise completa de vídeo + 1 uso do gerador Make Viral + 1 uso do gerador de modelo de vídeo para essa análise. Ao se cadastrar você ganha 1 crédito grátis. O acesso anual (R$29,90) adiciona 5 créditos." },
            { q: "É mensalidade?", a: "Não. É pagamento único que libera a ferramenta por 12 meses. Sem cobrança recorrente." },
            { q: "E se meus créditos acabarem?", a: "Compre um pacote de recarga (5 ou 10 créditos). Os créditos são adicionados automaticamente à sua conta pelo e-mail da compra." },
            { q: "Posso testar antes de pagar?", a: "Sim. Ao criar sua conta você recebe 1 crédito grátis — o suficiente para 1 análise completa." },
            { q: "Funciona com TikTok de outros países?", a: "Sim. Você cola um vídeo gringo e a ferramenta traduz e adapta a fórmula para o seu mercado automaticamente." },
          ].map((f) => (
            <details key={f.q} className="p-5 rounded-2xl bg-card border border-border group">
              <summary className="cursor-pointer font-semibold flex items-center justify-between">
                {f.q}
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-open:rotate-90" />
              </summary>
              <p className="text-sm text-muted-foreground mt-3">{f.a}</p>
            </details>
          ))}
        </RevealGrid>
      </section>

      {/* FINAL CTA */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h2 className="text-3xl sm:text-5xl font-bold mb-4">Seu próximo viral está a 1 link de distância.</h2>
        <p className="text-muted-foreground mb-8">Comece grátis com 1 crédito — sem cartão.</p>
        <FreeCTA />
      </section>

      {/* WhatsApp Support Bubble */}
      <a
        href="https://wa.me/5531981096698"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#25D366] text-white shadow-lg hover:scale-105 transition-transform"
      >
        <MessageCircle className="size-5" />
        <span className="text-sm font-semibold">Suporte</span>
      </a>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} ViralRaiox — Todos os direitos reservados
      </footer>
    </div>
  );
}
