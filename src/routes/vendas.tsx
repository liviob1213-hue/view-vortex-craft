import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Sparkles, Check, Zap, Flame, Brain, Megaphone, Film, Users, Target, Gauge, Wand2, ShieldCheck, Clock, ArrowRight, MessageCircle } from "lucide-react";

const KIWIFY_BASIC_URL = "https://pay.kiwify.com.br/l7YOdII";
const KIWIFY_PRO_URL = "https://pay.kiwify.com.br/o6M5OVr";

export const Route = createFileRoute("/vendas")({
  head: () => ({
    meta: [
      { title: "ViralRaiox — Descubra a fórmula viral de qualquer vídeo do TikTok" },
      { name: "description", content: "Cole um link do TikTok e a IA entrega o raio-x completo: hook, gatilhos, roteiro, nota viral e modelos prontos para você gravar." },
      { property: "og:title", content: "ViralRaiox — A fábrica de vídeos virais com IA" },
      { property: "og:description", content: "Descubra exatamente por que um vídeo viralizou e gere novos roteiros prontos para gravar em segundos." },
    ],
  }),
  component: SalesPage,
});

function CTA({ children = "Quero começar a viralizar agora", size = "lg" as "lg" | "default", href = KIWIFY_BASIC_URL }: { children?: React.ReactNode; size?: "lg" | "default"; href?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block w-full sm:w-auto">
      <Button size={size} className="w-full sm:w-auto h-14 px-8 text-base font-bold gradient-primary text-white border-0 glow hover:opacity-90">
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
          <Sparkles className="size-3 text-primary" /> A IA que faz a engenharia reversa de qualquer viral — <b>3 créditos grátis no cadastro</b>
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-5 leading-[1.05]">
          Pare de chutar.<br />
          Descubra <span className="gradient-text">por que um vídeo viralizou</span><br className="hidden sm:block" />
          e copie a fórmula em segundos.
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Cole o link de qualquer TikTok viral. Em menos de 1 minuto você recebe o raio-x completo do vídeo + 3 novos roteiros prontos para você gravar e bater milhões de views.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <CTA />
          <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            ou teste grátis com 3 créditos <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> 3 créditos grátis no cadastro</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Sem cartão para testar</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Cancele quando quiser</span>
        </div>
      </section>

      {/* PROBLEMA */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Você posta, posta, posta… e nada viraliza.</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Enquanto isso, criadores menos experientes estouram milhões de views copiando estruturas que funcionam. O segredo nunca foi sorte — é <b className="text-foreground">engenharia de conteúdo</b>.</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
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
        </div>
      </section>

      {/* SOLUÇÃO / FEATURES */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold mb-4">A SOLUÇÃO</div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">A IA dissecando o viral para você</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">O ViralRaiox abre o vídeo, transcreve, analisa os gatilhos psicológicos e devolve um relatório completo — mais um novo modelo pronto para você gravar.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {[
            { i: <Flame />, t: "Hook decifrado", d: "Descubra exatamente o que prendeu o espectador nos primeiros 3 segundos." },
            { i: <Brain />, t: "Gatilhos psicológicos", d: "Curiosidade, controvérsia, prova social, contraste — a IA aponta cada um." },
            { i: <Megaphone />, t: "CTA identificado", d: "Veja a chamada para ação que converteu views em comentários e shares." },
            { i: <Film />, t: "Roteiro completo", d: "Estrutura narrativa bloco a bloco com tempo aproximado de cada parte." },
            { i: <Users />, t: "Público-alvo (ICP)", d: "Quem é exatamente a pessoa que parou para assistir e por quê." },
            { i: <Target />, t: "Nota viral 0-100", d: "Score baseado em engajamento real (likes + comentários + shares / views)." },
            { i: <Gauge />, t: "Ritmo e retenção", d: "Análise de pacing — por que o vídeo segura até o fim." },
            { i: <Wand2 />, t: "3 modelos novos prontos", d: "Roteiro novo + hook novo + descrição + hashtags + prompt para Heygen / Sora." },
          ].map((f, i) => (
            <div key={i} className="p-5 rounded-2xl bg-card border border-border card-shadow flex gap-4">
              <div className="size-10 shrink-0 rounded-xl gradient-primary grid place-items-center text-white">{f.i}</div>
              <div>
                <h3 className="font-semibold mb-1">{f.t}</h3>
                <p className="text-sm text-muted-foreground">{f.d}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center"><CTA /></div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Em 3 passos você tem seu próximo viral</h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { n: "1", t: "Cole o link", d: "Qualquer TikTok que esteja viralizando, do Brasil ou da gringa." },
            { n: "2", t: "Receba o raio-x", d: "Hook, roteiro, gatilhos, nota viral e tudo que fez o vídeo bombar." },
            { n: "3", t: "Gere 3 modelos", d: "Roteiros novos com a mesma fórmula vencedora, prontos para gravar." },
          ].map((s) => (
            <div key={s.n} className="p-6 rounded-2xl bg-card border border-border text-center card-shadow">
              <div className="size-12 mx-auto rounded-full gradient-primary text-white grid place-items-center font-bold text-lg mb-3 glow">{s.n}</div>
              <h3 className="font-semibold mb-1">{s.t}</h3>
              <p className="text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold mb-4">PLANOS</div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Investimento que volta em 1 video viral</h2>
          <p className="text-muted-foreground">Planos mensais, sem fidelidade, cancele a qualquer momento.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Plano Básico */}
          <div className="p-8 rounded-3xl bg-card border border-border card-shadow relative overflow-hidden">
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-sm uppercase tracking-widest text-muted-foreground font-semibold">Plano Básico</span>
            </div>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-5xl font-bold">R$ 29,90</span>
              <span className="text-muted-foreground">/mês</span>
            </div>
            <ul className="space-y-3 mb-8">
              {[
                "4 créditos por mês",
                "Cada crédito = 1 análise completa de vídeo",
                "Até 10 modelos de vídeo por análise",
                "Modo Influencer (UGC) + modo Criativo",
                "Histórico de todas as análises",
                "Suporte por WhatsApp",
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm">
                  <Check className="size-5 text-primary shrink-0 mt-0.5" /> <span>{b}</span>
                </li>
              ))}
            </ul>
            <CTA href={KIWIFY_BASIC_URL}>Assinar Básico</CTA>
          </div>

          {/* Plano Pro */}
          <div className="p-8 rounded-3xl bg-gradient-to-b from-card to-background border-2 border-primary card-shadow relative overflow-hidden">
            <div className="absolute -top-6 right-6 size-32 rounded-full gradient-primary opacity-20 blur-3xl pointer-events-none" />
            <div className="absolute top-4 right-4 px-3 py-1 rounded-full gradient-primary text-white text-xs font-bold glow">MAIS POPULAR</div>
            <div className="relative">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-sm uppercase tracking-widest text-primary font-semibold">Plano Pro</span>
              </div>
              <div className="flex items-baseline gap-2 mb-6">
                <span className="text-5xl font-bold">R$ 49,90</span>
                <span className="text-muted-foreground">/mês</span>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  "8 créditos por mês (o dobro do Básico)",
                  "Cada crédito = 1 análise completa de vídeo",
                  "Até 10 modelos de vídeo por análise",
                  "Escolha a duração do vídeo (15s, 30s, 60s, 90s)",
                  "Modo Influencer (UGC) + modo Criativo",
                  "Suporte prioritário no WhatsApp",
                  "Acabou os créditos? Peça mais no suporte",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm">
                    <Check className="size-5 text-primary shrink-0 mt-0.5" /> <span>{b}</span>
                  </li>
                ))}
              </ul>
              <CTA href={KIWIFY_PRO_URL}>Assinar Pro</CTA>
              <p className="text-xs text-muted-foreground mt-4 inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5" /> Pagamento 100% seguro via Kiwify
              </p>
            </div>
          </div>
        </div>

        {/* Mensagem para assinantes que acabaram os créditos */}
        <div className="mt-8 p-6 rounded-2xl border border-primary/40 bg-primary/5 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <div className="size-12 shrink-0 rounded-full bg-[#25D366] grid place-items-center text-white">
            <MessageCircle className="size-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold mb-1">Já é assinante e os créditos acabaram?</h3>
            <p className="text-sm text-muted-foreground">
              Sem problema! Mande uma mensagem no nosso suporte pelo WhatsApp <b className="text-foreground">(31) 98109-6698</b> pedindo mais créditos que vamos te ajudar.
            </p>
          </div>
          <a
            href="https://wa.me/5531981096698?text=Ol%C3%A1%2C%20sou%20assinante%20do%20ViralRaiox%20e%20gostaria%20de%20pedir%20mais%20cr%C3%A9ditos."
            target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#25D366] text-white font-semibold shadow hover:opacity-90 whitespace-nowrap"
          >
            <MessageCircle className="size-4" /> Pedir créditos
          </a>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Quer testar antes? <Link to="/auth" className="text-primary underline">Crie sua conta grátis</Link> e ganhe 3 créditos para fazer análises.
        </p>
      </section>


      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-10">Perguntas frequentes</h2>
        <div className="space-y-3">
          {[
            { q: "Como funcionam os créditos?", a: "Cada crédito permite uma análise completa de vídeo + até 3 modelagens (roteiros novos) baseadas nessa mesma análise. O plano mensal vem com 4 créditos." },
            { q: "Posso testar antes de pagar?", a: "Sim. Ao criar sua conta você recebe 3 créditos grátis — o suficiente para 3 análises completas + modelagens." },
            { q: "Funciona com TikTok de outros países?", a: "Sim. Você cola um vídeo gringo e a ferramenta traduz e adapta a fórmula para o seu mercado automaticamente." },
            { q: "O que acontece se eu cancelar?", a: "Você mantém acesso até o fim do mês pago. Sem multas, sem fidelidade." },
            { q: "Os modelos gerados copiam o vídeo original?", a: "Não. A IA usa a estrutura vencedora (hook, gatilhos, ritmo) mas cria uma ideia 100% nova no seu nicho." },
          ].map((f) => (
            <details key={f.q} className="p-5 rounded-2xl bg-card border border-border group">
              <summary className="cursor-pointer font-semibold flex items-center justify-between">
                {f.q}
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-open:rotate-90" />
              </summary>
              <p className="text-sm text-muted-foreground mt-3">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h2 className="text-3xl sm:text-5xl font-bold mb-4">Seu próximo viral está a 1 link de distância.</h2>
        <p className="text-muted-foreground mb-8">Pare de adivinhar. Deixe a IA mostrar o caminho.</p>
        <CTA />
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
