import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { ROSTER_STATUS, type Athlete } from "@/lib/data";

export function AthleteDialog({
  open,
  onOpenChange,
  athlete,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  athlete?: Athlete | null;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState(() => ({
    full_name: athlete?.full_name ?? "",
    jersey_number: athlete?.jersey_number != null ? String(athlete.jersey_number) : "",
    sport: athlete?.sport ?? "Football",
    team: athlete?.team ?? "First Team",
    position: athlete?.position ?? "",
    roster_status: athlete?.roster_status ?? "active",
    birth_date: athlete?.birth_date ?? "",
    height_cm: athlete?.height_cm != null ? String(athlete.height_cm) : "",
    weight_kg: athlete?.weight_kg != null ? String(athlete.weight_kg) : "",
  }));

  const save = useMutation({
    mutationFn: async () => {
      const name = form.full_name.trim();
      if (name.length < 2) throw new Error("Enter the athlete's full name.");
      const num = form.jersey_number.trim() === "" ? null : Number(form.jersey_number);
      if (num != null && (!Number.isInteger(num) || num < 0 || num > 99)) throw new Error("Number must be 0–99.");
      const payload = {
        full_name: name,
        jersey_number: num,
        sport: form.sport.trim() || "Football",
        team: form.team.trim() || "First Team",
        position: form.position.trim() || null,
        roster_status: form.roster_status,
        birth_date: form.birth_date || null,
        height_cm: form.height_cm.trim() ? Math.round(Number(form.height_cm)) : null,
        weight_kg: form.weight_kg.trim() ? Number(form.weight_kg) : null,
        updated_at: new Date().toISOString(),
      };
      const { error } = athlete
        ? await supabase.from("athletes").update(payload).eq("id", athlete.id)
        : await supabase.from("athletes").insert({ ...payload, roster_source: "Added by staff" });
      if (error) throw new Error(error.code === "23505" ? "An athlete with this name already exists." : error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["athletes"] });
      toast.success(athlete ? "Athlete updated" : "Athlete created");
      onOpenChange(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const field = "mt-1 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const label = "block text-xs font-medium text-muted-foreground";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{athlete ? "Edit athlete" : "Create athlete"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }}>
          <label className={label}>Full name<input className={field} value={form.full_name} onChange={set("full_name")} required maxLength={100} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>Number<input className={field} inputMode="numeric" value={form.jersey_number} onChange={set("jersey_number")} maxLength={2} /></label>
            <label className={label}>Status
              <select className={field} value={form.roster_status} onChange={set("roster_status")}>
                {Object.entries(ROSTER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>Sport<input className={field} value={form.sport} onChange={set("sport")} maxLength={50} /></label>
            <label className={label}>Team<input className={field} value={form.team} onChange={set("team")} maxLength={50} /></label>
          </div>
          <label className={label}>Position or event<input className={field} value={form.position} onChange={set("position")} maxLength={50} /></label>
          <div className="grid grid-cols-3 gap-3">
            <label className={label}>Birth date<input type="date" className={field} value={form.birth_date} onChange={set("birth_date")} /></label>
            <label className={label}>Height (cm)<input inputMode="numeric" className={field} value={form.height_cm} onChange={set("height_cm")} maxLength={3} /></label>
            <label className={label}>Weight (kg)<input inputMode="decimal" className={field} value={form.weight_kg} onChange={set("weight_kg")} maxLength={5} /></label>
          </div>
          {athlete && <p className="text-xs text-muted-foreground">Athlete ID {athlete.athlete_code} cannot be changed.</p>}
          <button type="submit" disabled={save.isPending} className="h-11 w-full rounded-lg bg-primary font-semibold text-primary-foreground disabled:opacity-60">
            {save.isPending ? "Saving…" : athlete ? "Save changes" : "Create athlete"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
