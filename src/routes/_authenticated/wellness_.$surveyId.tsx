import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, ChevronLeft, Minus, Plus } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { NotFoundScreen } from "@/components/RecoveryScreen";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { athletesQuery, SESSION_TYPES, type SessionType } from "@/lib/data";
import {
  surveysQuery, responsesQuery, answersFor, SCALE_ANCHORS, MEASURE_LABEL, BODY_AREAS, fmtDateTime,
  type Answers, type ScaleKey,
} from "@/lib/wellness";

export const Route = createFileRoute("/_authenticated/wellness_/$surveyId")({
  head: () => ({
    meta: [
      { title: "Wellness Survey | Football Rehab & Performance" },
      { name: "description", content: "Post-session wellness questionnaire." },
      { property: "og:title", content: "Wellness Survey | Football Rehab & Performance" },
      { property: "og:description", content: "Post-session wellness questionnaire." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
  notFoundComponent: () => <NotFoundScreen />,
});

type Step = ScaleKey | "sleep_hours" | "pain" | "review";
const STEPS: Step[] = ["sleep_quality", "sleep_hours", "fatigue", "soreness", "stress", "mood", "readiness", "pain", "review"];
const QUESTION: Record<Exclude<Step, "review">, string> = {
  sleep_quality: "How well did you sleep last night?",
  sleep_hours: "How many hours did you sleep last night?",
  fatigue: "How fatigued do you feel?",
  soreness: "How sore are your muscles?",
  stress: "How stressed do you feel?",
  mood: "How is your mood?",
  readiness: "How recovered and ready do you feel?",
  pain: "Do you have any pain or discomfort?",
};

function Page() {
  const { surveyId } = Route.useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: surveys, isLoading } = useQuery(surveysQuery);
  const { data: responses } = useQuery(responsesQuery);
  const { data: athletes = [] } = useQuery(athletesQuery);
  const survey = surveys?.find((s) => s.id === surveyId);
  const athlete = athletes.find((a) => a.id === survey?.athlete_id);

  const [answers, setAnswers] = useState<Answers>({});
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!loaded && survey && responses) {
      setAnswers(answersFor(survey.id, responses));
      setLoaded(true);
    }
  }, [loaded, survey, responses]);

  const isOwn = !!me && !me.isStaff;
  const staffMode = !!me?.isStaff;

  const save = useMutation({
    mutationFn: async (submit: boolean) => {
      const payload = {
        sleep_quality: answers.sleep_quality ?? null,
        sleep_hours: answers.sleep_hours ?? null,
        fatigue: answers.fatigue ?? null,
        soreness: answers.soreness ?? null,
        stress: answers.stress ?? null,
        mood: answers.mood ?? null,
        readiness: answers.readiness ?? null,
        pain: answers.pain ?? null,
        pain_area: answers.pain ? answers.pain_area ?? null : null,
        pain_comment: answers.pain ? answers.pain_comment ?? null : null,
      };
      const { data, error } = await supabase.rpc("save_wellness_survey", {
        _survey_id: surveyId, _answers: payload, _submit: submit, _athlete_confirmed: staffMode && confirmed,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["wellness"] });
      if (res === "submitted") setDone(true);
      else toast.success("Draft saved. You can finish it later.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || (survey && !loaded)) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!survey) return <NotFoundScreen />;

  const sessionLabel = `${SESSION_TYPES[survey.sessions?.session_type as SessionType] ?? "Session"} · ${survey.sessions ? fmtDateTime(survey.sessions.starts_at) : ""}`;
  const header = (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <Avatar name={athlete?.full_name ?? "Athlete"} photoUrl={athlete?.photo_url} className="h-14 w-14 text-sm" />
      <div className="min-w-0">
        <p className="truncate font-display text-base font-bold text-foreground">{athlete?.full_name ?? "Athlete"}</p>
        <p className="truncate text-sm text-muted-foreground">{sessionLabel}</p>
      </div>
    </div>
  );

  if (done || survey.status === "submitted") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        {header}
        <div className="rounded-2xl border border-border bg-card p-6 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-primary-strong" />
          <p className="mt-3 font-display text-lg font-bold text-foreground">{done ? "Wellness survey submitted" : "Already submitted"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {survey.submitted_at ? `Submitted ${fmtDateTime(survey.submitted_at)}. ` : "Thank you. "}
            Submitted surveys can't be changed.
          </p>
          <Link to="/wellness" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-medium text-primary-foreground">Back to Wellness Check</Link>
        </div>
      </div>
    );
  }

  const cur = STEPS[step]!;
  const answered = (s: Step) => s === "review" || (s === "pain" ? answers.pain !== undefined : answers[s] !== undefined);
  const allAnswered = STEPS.every(answered);
  const setScale = (k: ScaleKey, v: number) => {
    setAnswers((a) => ({ ...a, [k]: v }));
    setTimeout(() => setStep((i) => Math.min(i + 1, STEPS.length - 1)), 180);
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <button onClick={() => nav({ to: "/wellness" })} className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4" />Wellness Check</button>
      {header}
      <div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{cur === "review" ? "Review" : `Question ${step + 1} of ${STEPS.length - 1}`}</span>
          <span>{STEPS.filter((s) => s !== "review" && answered(s)).length} answered</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={step} aria-valuemin={0} aria-valuemax={STEPS.length - 1}>
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        {cur !== "review" && <p className="font-display text-lg font-bold text-foreground">{QUESTION[cur]}</p>}

        {cur in SCALE_ANCHORS && (
          <div className="mt-5">
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={MEASURE_LABEL[cur as ScaleKey]}>
              {[1, 2, 3, 4, 5].map((v) => {
                const on = answers[cur as ScaleKey] === v;
                return (
                  <button key={v} role="radio" aria-checked={on} onClick={() => setScale(cur as ScaleKey, v)}
                    className={`h-14 rounded-xl border text-lg font-bold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary"}`}>
                    {v}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between gap-4 text-xs text-muted-foreground">
              <span>1 = {SCALE_ANCHORS[cur as ScaleKey][0]}</span>
              <span className="text-right">5 = {SCALE_ANCHORS[cur as ScaleKey][1]}</span>
            </div>
          </div>
        )}

        {cur === "sleep_hours" && (
          <div className="mt-5">
            <div className="flex items-center justify-center gap-4">
              <button aria-label="Less" className="flex h-14 w-14 items-center justify-center rounded-xl border border-border" onClick={() => setAnswers((a) => ({ ...a, sleep_hours: Math.max(0, (a.sleep_hours ?? 8) - 0.5) }))}><Minus className="h-5 w-5" /></button>
              <p className="w-28 text-center font-display text-4xl font-bold text-foreground">{answers.sleep_hours ?? "—"}<span className="text-base text-muted-foreground"> h</span></p>
              <button aria-label="More" className="flex h-14 w-14 items-center justify-center rounded-xl border border-border" onClick={() => setAnswers((a) => ({ ...a, sleep_hours: Math.min(16, (a.sleep_hours ?? 7.5) + 0.5) }))}><Plus className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                <button key={h} onClick={() => setAnswers((a) => ({ ...a, sleep_hours: h }))}
                  className={`h-12 rounded-xl border text-sm font-semibold ${answers.sleep_hours === h ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{h}h</button>
              ))}
            </div>
          </div>
        )}

        {cur === "pain" && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {([false, true] as const).map((v) => (
                <button key={String(v)} onClick={() => setAnswers((a) => ({ ...a, pain: v }))}
                  className={`h-14 rounded-xl border text-base font-bold ${answers.pain === v ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{v ? "Yes" : "No"}</button>
              ))}
            </div>
            {answers.pain && (
              <>
                <div>
                  <p className="text-sm font-medium text-foreground">Where? (optional)</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {BODY_AREAS.map((b) => (
                      <button key={b} onClick={() => setAnswers((a) => ({ ...a, pain_area: a.pain_area === b ? undefined : b }))}
                        className={`min-h-11 rounded-full border px-3 text-sm ${answers.pain_area === b ? "border-primary bg-accent text-primary-strong" : "border-border"}`}>{b}</button>
                    ))}
                  </div>
                </div>
                <label className="block text-sm font-medium text-foreground">
                  Comment (optional)
                  <textarea maxLength={500} rows={3} value={answers.pain_comment ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, pain_comment: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-sm" />
                </label>
                <p className="text-xs text-muted-foreground">This lets the physio team know. It is not a diagnosis.</p>
              </>
            )}
          </div>
        )}

        {cur === "review" && (
          <div className="space-y-3">
            <p className="font-display text-lg font-bold text-foreground">Check your answers</p>
            <ul className="divide-y divide-border text-sm">
              {STEPS.filter((s) => s !== "review").map((s, i) => (
                <li key={s} className="flex items-center justify-between py-2">
                  <button className="text-left text-muted-foreground underline-offset-2 hover:underline" onClick={() => setStep(i)}>{s === "pain" ? "Pain or discomfort" : MEASURE_LABEL[s as ScaleKey | "sleep_hours"]}</button>
                  <span className={`font-semibold ${answered(s) ? "text-foreground" : "text-destructive"}`}>
                    {s === "pain" ? (answers.pain === undefined ? "Not answered" : answers.pain ? `Yes${answers.pain_area ? ` · ${answers.pain_area}` : ""}` : "No")
                      : answers[s as ScaleKey] ?? "Not answered"}
                  </span>
                </li>
              ))}
            </ul>
            {staffMode && (
              <label className="flex min-h-11 items-start gap-3 rounded-xl bg-muted p-3 text-sm">
                <input type="checkbox" className="mt-1 h-5 w-5" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                <span>The athlete gave me these answers themselves. I have not guessed or filled any in.</span>
              </label>
            )}
            <button disabled={!allAnswered || save.isPending || (staffMode && !confirmed)} onClick={() => save.mutate(true)}
              className="h-14 w-full rounded-xl bg-primary font-display text-base font-bold text-primary-foreground disabled:opacity-50">
              {save.isPending ? "Submitting…" : "Submit Wellness Survey"}
            </button>
            {!allAnswered && <p className="text-center text-xs text-destructive">Answer every question to submit.</p>}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button disabled={step === 0} onClick={() => setStep((i) => i - 1)} className="h-12 flex-1 rounded-xl border border-border text-sm font-medium disabled:opacity-40">Back</button>
        {(isOwn || staffMode) && (
          <button disabled={save.isPending} onClick={() => save.mutate(false)} className="h-12 flex-1 rounded-xl border border-border text-sm font-medium">Save draft</button>
        )}
        {cur !== "review" && (
          <button disabled={!answered(cur)} onClick={() => setStep((i) => i + 1)} className="h-12 flex-1 rounded-xl bg-sidebar text-sm font-medium text-sidebar-foreground disabled:opacity-40">Next</button>
        )}
      </div>
    </div>
  );
}
