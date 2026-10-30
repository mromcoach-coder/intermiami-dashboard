import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useMe } from "@/hooks/useAuth";
import { askWellness, type AskResult } from "@/lib/wellness-ask.functions";
import { PageHead, WEmpty, WPanel } from "@/components/wellness/parts";

export const Route = createFileRoute("/_authenticated/wellness-ask")({
  head: () => ({
    meta: [
      { title: "Ask Wellness AI | Football Rehab & Performance" },
      { name: "description", content: "Ask questions about wellness surveys and get summaries backed by recorded answers and dates." },
      { property: "og:title", content: "Ask Wellness AI | Football Rehab & Performance" },
      { property: "og:description", content: "AI summaries of player wellness data for staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { data: me } = useMe();
  const ask = useServerFn(askWellness);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<AskResult | null>(null);

  if (me && !me.isStaff) return <div className="space-y-4 p-4 md:p-6"><WEmpty>Only coaching and medical staff can use this feature.</WEmpty></div>;

  async function submit() {
    if (q.trim().length < 3 || busy) return;
    setBusy(true);
    setRes(null);
    try {
      setRes(await ask({ data: { question: q } }));
    } catch (e) {
      setRes({ ok: false, error: e instanceof Error ? e.message : "Request failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 p-4 md:p-6">
      <PageHead icon={<Sparkles className="h-5 w-5" />} title="Ask Wellness AI" text="Ask in plain language. Answers cite athletes and survey dates." />
      <WPanel title="Your question">
        <textarea
          value={q}
          onChange={(e) => setQ(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="e.g. Who reported the highest fatigue this week?"
          className="w-full rounded-xl border border-border bg-background p-3 text-base text-foreground"
        />
        <button onClick={submit} disabled={busy || q.trim().length < 3} className="mt-3 min-h-12 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
          {busy ? "Analysing surveys…" : "Ask"}
        </button>
      </WPanel>
      {res && (
        <WPanel title="Answer" {...(res.ok ? { subtitle: `Based on ${res.records} submitted surveys (${res.from} → ${res.to}). AI-generated — verify before acting.` } : {})}>
          {res.ok ? <p className="whitespace-pre-wrap text-sm text-foreground">{res.answer}</p> : <p className="text-sm text-destructive">{res.error}</p>}
        </WPanel>
      )}
    </div>
  );
}
