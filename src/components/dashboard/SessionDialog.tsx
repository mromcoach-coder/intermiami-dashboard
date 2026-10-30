import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { SESSION_STATUS, SESSION_TYPES, type Athlete, type Session } from "@/lib/data";

function toLocalInput(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SessionDialog({
  open,
  onOpenChange,
  athletes,
  session,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  athletes: Athlete[];
  session?: Session | null;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState(() => ({
    athlete_id: session?.athlete_id ?? athletes[0]?.id ?? "",
    session_type: session?.session_type ?? "physiotherapy",
    starts_at: toLocalInput(session?.starts_at),
    location: session?.location ?? "",
    staff_name: session?.staff_name ?? "",
    status: session?.status ?? "scheduled",
    duration_minutes: session?.duration_minutes != null ? String(session.duration_minutes) : "",
    rpe: session?.rpe != null ? String(session.rpe) : "",
    comment: session?.comment ?? "",
  }));

  const save = useMutation({
    mutationFn: async () => {
      const dur = form.duration_minutes.trim() ? Number(form.duration_minutes) : null;
      const rpe = form.rpe ? Number(form.rpe) : null;
      if (dur != null && (!Number.isInteger(dur) || dur < 1 || dur > 600)) throw new Error("Duration must be 1–600 minutes.");
      const payload = { ...form, starts_at: new Date(form.starts_at).toISOString(), duration_minutes: dur, rpe, comment: form.comment.trim() || null };
      const { error } = session
        ? await supabase.from("sessions").update(payload).eq("id", session.id)
        : await supabase.from("sessions").insert(payload);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sessions"] });
      qc.invalidateQueries({ queryKey: ["wellness"] });
      toast.success(session ? "Session updated" : "Session booked");
      onOpenChange(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const field = "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{session ? "Edit session" : "Book a session"}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <label className="block text-xs font-medium text-muted-foreground">Athlete
            <select className={field} value={form.athlete_id} onChange={set("athlete_id")} required>
              {athletes.map((a) => (
                <option key={a.id} value={a.id}>{a.jersey_number ? `#${a.jersey_number} ` : ""}{a.full_name}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-muted-foreground">Session type
            <select className={field} value={form.session_type} onChange={set("session_type")}>
              {Object.entries(SESSION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="block text-xs font-medium text-muted-foreground">Date and time
            <input type="datetime-local" className={field} value={form.starts_at} onChange={set("starts_at")} required />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">Location
              <input className={field} value={form.location} onChange={set("location")} maxLength={80} />
            </label>
            <label className="block text-xs font-medium text-muted-foreground">Staff member
              <input className={field} value={form.staff_name} onChange={set("staff_name")} maxLength={80} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">Duration (min)
              <input className={field} inputMode="numeric" value={form.duration_minutes} onChange={set("duration_minutes")} maxLength={3} />
            </label>
            <label className="block text-xs font-medium text-muted-foreground">Effort (RPE 1–10)
              <select className={field} value={form.rpe} onChange={set("rpe")}>
                <option value="">Not recorded</option>
                {Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
              </select>
            </label>
          </div>
          {form.duration_minutes && form.rpe && <p className="text-xs text-muted-foreground">Session load: {Number(form.duration_minutes) * Number(form.rpe)} (minutes × RPE)</p>}
          <label className="block text-xs font-medium text-muted-foreground">Comment
            <textarea className={`${field} h-20 py-2`} value={form.comment} onChange={set("comment")} maxLength={1000} />
          </label>
          {session && (
            <label className="block text-xs font-medium text-muted-foreground">Status
              <select className={field} value={form.status} onChange={set("status")}>
                {Object.entries(SESSION_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          )}
          <button disabled={save.isPending} className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            {session ? "Save changes" : "Book session"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
