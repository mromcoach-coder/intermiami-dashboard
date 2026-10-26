import {
  LayoutDashboard,
  Users,
  ClipboardPlus,
  HeartPulse,
  Dumbbell,
  Waves,
  StretchHorizontal,
  CalendarDays,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  to:
    | "/"
    | "/athletes"
    | "/injury-register"
    | "/rehabilitation-plans"
    | "/training-sessions"
    | "/hydrotherapy"
    | "/pilates-recovery"
    | "/calendar"
    | "/reports"
    | "/settings";
  icon: LucideIcon;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", to: "/", icon: LayoutDashboard, description: "Squad overview at a glance." },
  { title: "Athletes", to: "/athletes", icon: Users, description: "Football players and athletics squad." },
  { title: "Injury Register", to: "/injury-register", icon: ClipboardPlus, description: "Record and track injuries." },
  { title: "Rehabilitation Plans", to: "/rehabilitation-plans", icon: HeartPulse, description: "Return-to-play programmes." },
  { title: "Training Sessions", to: "/training-sessions", icon: Dumbbell, description: "Strength and conditioning sessions." },
  { title: "Hydrotherapy", to: "/hydrotherapy", icon: Waves, description: "Pool-based recovery sessions." },
  { title: "Pilates & Recovery", to: "/pilates-recovery", icon: StretchHorizontal, description: "Mobility, Pilates and recovery work." },
  { title: "Calendar", to: "/calendar", icon: CalendarDays, description: "Appointments and session schedule." },
  { title: "Reports", to: "/reports", icon: BarChart3, description: "Injury and rehabilitation reports." },
  { title: "Settings", to: "/settings", icon: Settings, description: "Application preferences." },
];
