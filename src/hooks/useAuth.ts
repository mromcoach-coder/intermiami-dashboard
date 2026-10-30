import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "coach" | "sc_coach" | "physio" | "doctor" | "athlete";

export const ROLE_LABEL: Record<AppRole, string> = {
  coach: "Coach",
  sc_coach: "S&C Coach",
  physio: "Physiotherapist",
  doctor: "Doctor",
  athlete: "Athlete",
};

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const user = u.user;
      if (!user) return null;
      const [{ data: profile }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      const roleList = (roles ?? []).map((r) => r.role as AppRole);
      const isStaff = roleList.some((r) => r !== "athlete");
      return {
        id: user.id,
        email: user.email ?? "",
        name: profile?.full_name || user.email || "Staff",
        roles: roleList,
        isStaff,
        roleLabel: roleList[0] ? ROLE_LABEL[roleList[0]] : "No role assigned",
      };
    },
  });
}
