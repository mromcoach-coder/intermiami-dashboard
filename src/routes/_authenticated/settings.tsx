import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe, ROLE_LABEL, type AppRole } from "@/hooks/useAuth";
import { allAthletesQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Users & roles | Football Rehab & Performance" },
      { name: "description", content: "Assign staff roles and link athlete logins to player profiles." },
      { property: "og:title", content: "Users & roles | Football Rehab & Performance" },
      { property: "og:description", content: "Assign staff roles and link athlete logins to player profiles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type AppUser = { id: string; email: string; full_name: string | null; roles: string[]; athlete_id: string | null };

const usersQuery = queryOptions({
  queryKey: ["app-users"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("list_app_users");
    if (error) throw error;
    return (data ?? []) as AppUser[];
  },
});

const ROLES: AppRole[] = ["coach", "sc_coach", "physio", "doctor", "athlete"];

function Page() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data: canManage, isLoading: checking } = useQuery({
    queryKey: ["can-manage-roles", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const { data } = await supabase.rpc("can_manage_roles", { _user_id: me!.id });
      return !!data;
    },
  });
  const users = useQuery({ ...usersQuery, enabled: !!canManage });
  const athletes = useQuery({ ...allAthletesQuery, enabled: !!canManage });

  if (checking || !me) return <p className="p-6 text-sm text-muted-foreground">Checking access…</p>;
  if (!canManage) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 text-center">
        <h1 className="font-display text-lg font-bold text-foreground">Access denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">Only doctors, physiotherapists and S&amp;C coaches can manage users and roles.</p>
      </div>
    );
  }

  async function setRole(user: AppUser, role: string) {
    for (const r of user.roles) {
      if (r !== role) {
        const { error } = await supabase.from("user_roles").delete().eq("user_id", user.id).eq("role", r as AppRole);
        if (error) { toast.error(error.message); return; }
      }
    }
    if (role && !user.roles.includes(role)) {
      const { error } = await supabase.from("user_roles").insert({ user_id: user.id, role: role as AppRole });
      if (error) { toast.error(error.message); return; }
    }
    toast.success("Role updated");
    qc.invalidateQueries();
  }

  async function link(user: AppUser, athleteId: string) {
    if (user.athlete_id) {
      const { error } = await supabase.from("athletes").update({ user_id: null }).eq("id", user.athlete_id);
      if (error) { toast.error(error.message); return; }
    }
    if (athleteId) {
      const { error } = await supabase.from("athletes").update({ user_id: user.id }).eq("id", athleteId);
      if (error) { toast.error(error.message); return; }
    }
    toast.success("Athlete link updated");
    qc.invalidateQueries();
  }

  const select = "h-11 w-full rounded-lg border border-input bg-card px-2 text-sm text-foreground";
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Users &amp; roles</h1>
        <p className="text-sm text-muted-foreground">People create their own login on the sign-in page. Assign their role here, and link athlete logins to their player profile.</p>
      </div>
      {users.isLoading && <p className="text-sm text-muted-foreground">Loading users…</p>}
      {users.error && <p className="text-sm text-destructive">{(users.error as Error).message}</p>}
      <div className="space-y-3">
        {(users.data ?? []).map((u) => {
          const role = u.roles[0] ?? "";
          return (
            <div key={u.id} className="rounded-2xl border border-border bg-card p-4">
              <p className="font-semibold text-foreground">{u.full_name || u.email}</p>
              <p className="text-xs text-muted-foreground">{u.email}{u.id === me.id ? " · you" : ""}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-muted-foreground">Role
                  <select className={select} value={role} disabled={u.id === me.id} onChange={(e) => setRole(u, e.target.value)}>
                    <option value="">No role (no access)</option>
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                </label>
                {role === "athlete" && (
                  <label className="text-xs text-muted-foreground">Player profile
                    <select className={select} value={u.athlete_id ?? ""} onChange={(e) => link(u, e.target.value)}>
                      <option value="">Not linked</option>
                      {(athletes.data ?? []).filter((a) => !a.user_id || a.id === u.athlete_id).map((a) => (
                        <option key={a.id} value={a.id}>{a.full_name}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
