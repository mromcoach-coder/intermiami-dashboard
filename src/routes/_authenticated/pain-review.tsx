import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Stethoscope } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { athletesQuery, SESSION_TYPES } from "@/lib/data";
import { surveysQuery, responsesQuery, flagsQuery, fmtDateTime } from "@/lib/wellness";
import { PageHead, WEmpty, WPanel } from "@/components/wellness/parts";

type Filter = "open" | "reviewed" | "dismissed" | "all";

export const Route = createFileRoute("/_authenticated/pain-review")({
  head: () => ({
    meta: [
      { title: "Pain Review | Football Rehab & Performance" },
      { name: "description", content: "Physiotherapist review of wellness surveys reporting pain or comments, with follow-up." },
      { property: "og:title", content: "Pain Review | Football Rehab & Performance" },
      { property: "og:description", content: "Physiotherapist review of wellness surveys reporting pain or comments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const STATUS_LABEL: Record<string, string> = { open: "Pending follow-up", reviewed: "Followed up", dismissed: "No action needed" };

function Page() {
  const { data: me } = useMe();
  const isPhysio = !!me?.roles.includes("physio");
  const canRead = isPhysio || !!me?.roles.includes("sc_coach");
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("open");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { data: surveys = [] } = useQuery({ ...surveysQuery, enabled: canRead });
  const { data: responses = [] } = useQuery({ ...responsesQuery, enabled: canRead });
  const { data: flags = [] } = useQuery({ ...flagsQuery, enabled: canRead });
  const { data: athletes = [] } = useQuery(athletesQuery);

  const items = useMemo(() => {
    const bySurvey = new Map<string, Record<string, string | number | null>>();
    for (const r of responses) {
      const m = bySurvey.get(r.survey_id) ?? {};
      m[r.question] = r.value_text ?? r.value_numeric;
      bySurvey.set(r.survey_id, m);
    }
    return surveys
      .filter((s) => s.status === "submitted")
      .map((s) => {
        const a = bySurvey.get(s.id) ?? {};
        const flag = flags.find((f) => f.survey_id === s.id && f.flag_type === "pain_reported");
        return { s, a, flag, athlete: athletes.find((x) => x.id === s.athlete_id) };
      })
      .filter((i) => i.a["pain"] === "yes" || !!i.a["pain_comment"])
      .sort((x, y) => (y.s.submitted_at ?? "").localeCompare(x.s.submitted_at ?? ""));
  }, [surveys, responses, flags, athletes]);

  const shown = items.filter((i) => filter === "all" || (i.flag?.status ?? "open") === filter);

  const save = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("wellness_review_flags")
        .update({ status, review_note: notes[id]?.trim() || null, reviewed_by: me?.id ?? null, reviewed_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["wellness", "flags"] }); toast.success("Follow-up saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (me && !canRead) {
    return <div className="space-y-4"><PageHead icon={<Stethoscope className="h-5 w-5" />} title="Pain Review" text="Restricted to physiotherapists and performance staff." /><WEmpty>You don't have access to pain reports.</WEmpty></div>;
  }

  return (
    <div className="space-y-4">
      <PageHead icon={<Stethoscope className="h-5 w-5" />} title="Pain Review" text="Wellness surveys reporting pain or with a comment. A review prompt, not a diagnosis." />
      <div className="flex flex-wrap gap-2">
        {(["open", "reviewed", "dismissed", "all"] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`min-h-11 rounded-full border px-4 text-sm ${filter === f ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}>
            {f === "all" ? "All" : STATUS_LABEL[f]} ({items.filter((i) => f === "all" || (i.flag?.status ?? "open") === f).length})
          </button>
        ))}
      </div>
      <WPanel title="Reports" subtitle={isPhysio ? "Record your follow-up for each report. Changes are logged." : "Read-only — only physiotherapists record follow-up."}>
        {shown.length === 0 ? <WEmpty>No surveys in this list.</WEmpty> : (
          <ul className="space-y-3">
            {shown.map(({ s, a, flag, athlete }) => (
              <li key={s.id} className="rounded-xl border border-border p-3">
                <div className="flex items-center gap-3">
                  <Avatar name={athlete?.full_name ?? "Athlete"} photoUrl={athlete?.photo_url} className="h-10 w-10 text-xs" />
                  <div className="min-w-0 flex-1">
                    <Link to="/athletes/$athleteId" params={{ athleteId: s.athlete_id }} className="font-medium text-foreground hover:underline">{athlete?.full_name ?? "Athlete"}</Link>
                    <p className="text-xs text-muted-foreground">
                      {s.submitted_at ? fmtDateTime(s.submitted_at) : "—"} · {SESSION_TYPES[s.sessions?.session_type as keyof typeof SESSION_TYPES] ?? s.sessions?.session_type ?? "Session"}
                    </p>
                  </div>
                  <span className="rounded-full bg-accent px-2 py-1 text-xs text-primary-strong">{STATUS_LABEL[flag?.status ?? "open"]}</span>
                </div>
                <dl className="mt-3 grid gap-1 text-sm">
                  <div><dt className="inline text-muted-foreground">Pain: </dt><dd className="inline">{a["pain"] === "yes" ? "Yes" : "No"}{a["pain_area"] ? ` · ${String(a["pain_area"])}` : ""}</dd></div>
                  {a["pain_comment"] && <div><dt className="inline text-muted-foreground">Comment: </dt><dd className="inline">“{String(a["pain_comment"])}”</dd></div>}
                  <div className="text-xs text-muted-foreground">Fatigue {a["fatigue"] ?? "—"} · Soreness {a["soreness"] ?? "—"} · Readiness {a["readiness"] ?? "—"}</div>
                </dl>
                {flag?.review_note && <p className="mt-2 rounded-lg bg-muted p-2 text-xs">Follow-up note: {flag.review_note}{flag.reviewed_at ? ` (${fmtDateTime(flag.reviewed_at)})` : ""}</p>}
                {isPhysio && flag && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      value={notes[flag.id] ?? flag.review_note ?? ""}
                      onChange={(e) => setNotes((n) => ({ ...n, [flag.id]: e.target.value }))}
                      maxLength={1000}
                      placeholder="Follow-up note (e.g. spoke with athlete, assessment booked)"
                      className="min-h-20 w-full rounded-lg border border-input bg-background p-2 text-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button disabled={save.isPending} onClick={() => save.mutate({ id: flag.id, status: "reviewed" })} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Mark followed up</button>
                      <button disabled={save.isPending} onClick={() => save.mutate({ id: flag.id, status: "dismissed" })} className="min-h-11 rounded-lg border border-border px-4 text-sm">No action needed</button>
                      {flag.status !== "open" && <button disabled={save.isPending} onClick={() => save.mutate({ id: flag.id, status: "open" })} className="min-h-11 rounded-lg border border-border px-4 text-sm">Reopen</button>}
                    </div>
                  </div>
                )}
                {isPhysio && !flag && <p className="mt-2 text-xs text-muted-foreground">Comment without pain — no follow-up record attached.</p>}
              </li>
            ))}
          </ul>
        )}
      </WPanel>
    </div>
  );
}
