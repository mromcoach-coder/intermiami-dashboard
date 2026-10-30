import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AskResult = { ok: true; answer: string; records: number; from: string | null; to: string | null } | { ok: false; error: string };

const INSTRUCTIONS = `You are a sports-science assistant for a football club's staff.
Answer the coach's question ONLY from the wellness survey records provided as JSON.
Rules:
- Every claim must cite the athlete name and the submission date(s) (YYYY-MM-DD) it comes from.
- Scales are 1-5. Higher fatigue/soreness/stress = worse; higher sleep_quality/mood/readiness = better. sleep_hours is hours.
- If the records do not contain enough data to answer, say so plainly. Never invent values, athletes or dates.
- Do not diagnose. Pain reports are self-reported and need staff review.
- Reply in the same language as the question. Be concise: short summary, then bullet points with evidence.`;

/** Staff-only: answers a natural-language question using submitted wellness surveys the caller can read (RLS). */
export const askWellness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { question: string }) => {
    const q = String(input?.question ?? "").trim();
    if (q.length < 3 || q.length > 1000) throw new Error("Question must be 3–1000 characters.");
    return { question: q };
  })
  .handler(async ({ data, context }): Promise<AskResult> => {
    const sb = context.supabase;
    const { data: staff } = await sb.rpc("is_staff");
    if (!staff) return { ok: false, error: "Only coaching and medical staff can use this feature." };

    const [surveys, responses, athletes] = await Promise.all([
      sb.from("wellness_surveys").select("id, athlete_id, submitted_at, sessions(session_type, starts_at)").eq("status", "submitted").order("submitted_at", { ascending: false }).limit(400),
      sb.from("wellness_responses").select("survey_id, question, value_numeric, value_text"),
      sb.from("athletes").select("id, full_name"),
    ]);
    if (surveys.error || responses.error || athletes.error) return { ok: false, error: "Could not read wellness data." };

    const names = new Map((athletes.data ?? []).map((a) => [a.id, a.full_name]));
    const bySurvey = new Map<string, Record<string, string | number>>();
    for (const r of responses.data ?? []) {
      const m = bySurvey.get(r.survey_id) ?? {};
      m[r.question] = r.value_numeric != null ? Number(r.value_numeric) : (r.value_text ?? "");
      bySurvey.set(r.survey_id, m);
    }
    const records = (surveys.data ?? []).map((s) => {
      const sess = s.sessions as unknown as { session_type: string; starts_at: string } | null;
      return {
        athlete: names.get(s.athlete_id) ?? "Unknown",
        submitted: (s.submitted_at ?? "").slice(0, 10),
        session_type: sess?.session_type ?? null,
        session_date: sess?.starts_at?.slice(0, 10) ?? null,
        answers: bySurvey.get(s.id) ?? {},
      };
    });
    if (records.length === 0) return { ok: false, error: "There are no submitted wellness surveys yet, so there is nothing to summarise." };
    const dates = records.map((r) => r.submitted).filter(Boolean).sort();

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { ok: false, error: "AI is not configured." };
    const { createOpenAI } = await import("@ai-sdk/openai");
    const { streamText } = await import("ai");
    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });
    try {
      let failure: unknown = null;
      const result = streamText({
        model: provider.responses("openai/gpt-6-astra"),
        system: INSTRUCTIONS,
        messages: [{ role: "user", content: `Today: ${new Date().toISOString().slice(0, 10)}\nRecords (${records.length}):\n${JSON.stringify(records)}\n\nQuestion: ${data.question}` }],
        maxRetries: 0,
        onError: ({ error }) => { failure = error; },
        providerOptions: {
          openai: { forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", store: false, include: ["reasoning.encrypted_content"] },
        },
      });
      const answer = await result.text;
      if (failure) throw failure;
      if (!answer.trim()) return { ok: false, error: "The AI returned no answer for this question." };
      return { ok: true, answer, records: records.length, from: dates[0] ?? null, to: dates[dates.length - 1] ?? null };
    } catch (e) {
      const status = (e as { statusCode?: number })?.statusCode;
      console.error("askWellness AI error", status, e);
      if (status === 402) return { ok: false, error: "AI credits are used up. Add credits in Settings → Plans & credits." };
      if (status === 429) return { ok: false, error: "Too many requests right now. Please try again in a minute." };
      if (status === 403) return { ok: false, error: "AI access is blocked for this workspace." };
      return { ok: false, error: "The AI summary could not be generated. Please try again." };
    }
  });
