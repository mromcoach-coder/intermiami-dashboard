import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { athletesQuery, INJURY_CATEGORIES, PHASES, type Injury } from "@/lib/data";
import { BODY_REGIONS, canSeeClinicalNotes, SIDES } from "@/lib/injuries";

const field = "mt-1 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground";
const area = "mt-1 w-full rounded-lg border border-input bg-card p-3 text-sm text-foreground";
const lbl = "block text-xs font-medium text-muted-foreground";
const today = () => new Date().toISOString().slice(0, 10);

export function InjuryDialog({ injury, athleteId, onClose }: { injury?: Injury; athleteId?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const notesAllowed = canSeeClinicalNotes(me?.roles ?? []);
  const { data: athletes = [] } = useQuery(athletesQuery);
  const [f, setF] = useState<Record<string, string>>({
    athlete: injury?.athlete_id ?? athleteId ?? "",
    date: injury?.registered_on ?? today(),
    category: injury?.category ?? INJURY_CATEGORIES[0],
    region: injury?.body_region ?? "",
    side: injury?.side ?? "",
    description: injury?.description ?? "",
    staff: injury?.responsible_staff ?? "",
    status: injury?.status === "resolved" ? "resolved" : "active",
    phase: injury?.phase ?? "",
    review: injury?.next_review ?? "",
    note: "",
  });
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const v = (k: string) => f[k]?.trim() || null;

  const save = useMutation({
    mutationFn: async () => {
      if (!f["athlete"]) throw new Error("Choose an athlete.");
      const row = {
        athlete_id: f["athlete"]!, registered_on: f["date"]!, category: f["category"]!, body_region: v("region"), side: v("side"),
        description: v("description"), responsible_staff: v("staff"), phase: v("phase"), next_review: v("review"),
        ...(injury?.status === "cleared" ? {} : { status: f["status"]!, resolved_on: f["status"] === "resolved" ? (injury?.resolved_on ?? today()) : null }),
      };
      const res = injury
        ? await supabase.from("injuries").update(row).eq("id", injury.id).select("id").single()
        : await supabase.from("injuries").insert(row).select("id").single();
      if (res.error) throw new Error(res.error.message);
      if (notesAllowed && v("note")) {
        const { error } = await supabase.from("injury_clinical_notes").insert({ injury_id: res.data.id, note: v("note")! });
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success(injury ? "Injury updated" : "Injury registered"); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{injury ? `Edit ${injury.injury_code}` : "Register injury"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <label className={`${lbl} sm:col-span-2`}>Athlete
            <select required className={field} value={f["athlete"]} onChange={set("athlete")} disabled={!!injury}>
              <option value="">Choose…</option>
              {athletes.map((a) => <option key={a.id} value={a.id}>{a.jersey_number != null ? `#${a.jersey_number} ` : ""}{a.full_name}</option>)}
            </select>
          </label>
          <label className={lbl}>Injury date<input required type="date" className={field} value={f["date"]} onChange={set("date")} /></label>
          <label className={lbl}>Category<select className={field} value={f["category"]} onChange={set("category")}>{INJURY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className={lbl}>Body region<select className={field} value={f["region"]} onChange={set("region")}><option value="">Not set</option>{BODY_REGIONS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className={lbl}>Side<select className={field} value={f["side"]} onChange={set("side")}><option value="">Not set</option>{Object.entries(SIDES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className={`${lbl} sm:col-span-2`}>Description (as observed by staff)<textarea rows={2} className={area} value={f["description"]} onChange={set("description")} /></label>
          <label className={lbl}>Responsible professional<input className={field} value={f["staff"]} onChange={set("staff")} /></label>
          <label className={lbl}>Status
            {injury?.status === "cleared"
              ? <p className="mt-2 text-sm text-foreground">Cleared to return (change on the detail page)</p>
              : <select className={field} value={f["status"]} onChange={set("status")}><option value="active">Active</option><option value="resolved">Resolved</option></select>}
          </label>
          <label className={lbl}>{injury ? "Rehab phase" : "Initial rehab phase"}<select className={field} value={f["phase"]} onChange={set("phase")}><option value="">Not set</option>{Object.entries(PHASES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className={lbl}>Review date<input type="date" className={field} value={f["review"]} onChange={set("review")} /></label>
          {notesAllowed && <label className={`${lbl} sm:col-span-2`}>Clinical note (physio / doctor only)<textarea rows={3} className={area} value={f["note"]} onChange={set("note")} /></label>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={onClose} className="h-11 rounded-lg border border-border px-4 text-sm">Cancel</button>
            <button disabled={save.isPending} className="h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">{save.isPending ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
