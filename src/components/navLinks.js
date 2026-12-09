import {
  UserPlus,
  Users,
  History,
  Archive,
  ChartNoAxesCombined,
  Package,
  PackagePlus,
  Contact,
  LayoutDashboard,
  MessageSquare,
} from "lucide-react";

// `end` keeps the link from lighting up on deeper pages such as /admin/jobs/create-job.
export const ADMIN_LINKS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/jobs", label: "Jobs", icon: Package, end: true },
  { to: "/admin/jobs/create-job", label: "Create Job", icon: PackagePlus },
  { to: "/admin/partners", label: "Partners", icon: Users },
  { to: "/admin/customers", label: "Customers", icon: Contact },
  { to: "/admin/questions", label: "Questions", icon: MessageSquare },
  { to: "/admin/jobs/create-partner", label: "Create Partner", icon: UserPlus },
  { to: "/admin/stats", label: "Stats", icon: ChartNoAxesCombined },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: History },
  { to: "/admin/jobs/archived", label: "Archive", icon: Archive },
];

export const PARTNER_LINKS = [
  { to: "/partner/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/partner/jobs", label: "My Jobs", icon: Package, end: true },
  { to: "/partner/customers", label: "Customers", icon: Contact },
  { to: "/partner/questions", label: "Questions", icon: MessageSquare },
  { to: "/partner/stats", label: "Stats", icon: ChartNoAxesCombined },
];
