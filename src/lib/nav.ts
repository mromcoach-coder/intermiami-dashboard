import {
  LayoutDashboard,
  Shirt,
  Users,
  ClipboardPlus,
  HeartPulse,
  Dumbbell,
  Waves,
  StretchHorizontal,
  CalendarDays,
  BarChart3,
  Settings,
  SmilePlus,
  LineChart,
  Hourglass,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  to:
    | "/"
    | "/squad"
    | "/athletes"
    | "/injury-register"
    | "/rehabilitation-plans"
    | "/training-sessions"
    | "/hydrotherapy"
    | "/pilates-recovery"
    | "/calendar"
    | "/reports"
    | "/settings"
    | "/wellness"
    | "/wellness-analytics"
    | "/pending-surveys"
    | "/wellness-ask"
    | "/pain-review";
  icon: LucideIcon;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", to: "/", icon: LayoutDashboard, description: "Squad overview at a glance." },
  { title: "First-Team Squad", to: "/squad", icon: Shirt, description: "Verified first-team roster." },
  { title: "Athlete Profiles", to: "/athletes", icon: Users, description: "Individual athlete profiles." },
  { title: "Injury Register", to: "/injury-register", icon: ClipboardPlus, description: "Record and track injuries." },
  { title: "Rehabilitation Plans", to: "/rehabilitation-plans", icon: HeartPulse, description: "Return-to-play programmes." },
  { title: "Training Sessions", to: "/training-sessions", icon: Dumbbell, description: "Strength and conditioning sessions." },
  { title: "Hydrotherapy", to: "/hydrotherapy", icon: Waves, description: "Pool-based recovery sessions." },
  { title: "Pilates & Recovery", to: "/pilates-recovery", icon: StretchHorizontal, description: "Mobility, Pilates and recovery work." },
  { title: "Calendar", to: "/calendar", icon: CalendarDays, description: "Appointments and session schedule." },
  { title: "Wellness Check", to: "/wellness", icon: SmilePlus, description: "Post-session wellness surveys." },
  { title: "Wellness Analytics", to: "/wellness-analytics", icon: LineChart, description: "Wellness and readiness trends." },
  { title: "Pending Surveys", to: "/pending-surveys", icon: Hourglass, description: "Survey status and completion." },
  { title: "Pain Review", to: "/pain-review", icon: Stethoscope, description: "Physio follow-up of pain reports." },
  { title: "Ask Wellness AI", to: "/wellness-ask", icon: Sparkles, description: "AI summaries of wellness data." },
  { title: "Reports", to: "/reports", icon: BarChart3, description: "Injury and rehabilitation reports." },
  { title: "Settings", to: "/settings", icon: Settings, description: "Application preferences." },
];
