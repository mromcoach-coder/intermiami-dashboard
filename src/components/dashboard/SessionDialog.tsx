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
  }));

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...form, starts_at: new Date(form.starts_at).toISOString() };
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
