import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Target,
  Folder,
  Compass,
  Layers,
  LineChart,
  User,
} from "lucide-react";
import StatusBadge from "./StatusBadge";
import { useModeStore } from "./useModeStore";
import InstallPWAButton from "./InstallPWAButton";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors text-sm font-medium ${
    isActive
      ? "bg-primary text-white"
      : "text-[var(--text-muted)] hover:text-[var(--text-app)] hover:bg-[var(--card-muted)]"
  }`;

const Sidebar = () => {
  const mode = useModeStore((state) => state.mode);
  const isHoliday = mode === "Holiday";

  return (
    <aside className="hidden md:flex w-60 shrink-0 bg-[var(--card-bg)] text-[var(--text-app)] p-5 flex-col border-r border-[var(--nav-border)] h-full overflow-y-auto">
      <nav aria-label="Sidebar navigation" className="flex flex-col gap-1.5">
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={18} aria-hidden="true" />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/timetable" className={navLinkClass} data-tour="timetable">
          <Calendar size={18} aria-hidden="true" />
          <span>Timetable</span>
        </NavLink>
        <NavLink to="/resources" className={navLinkClass}>
          <Folder size={18} aria-hidden="true" />
          <span>Resources</span>
        </NavLink>
        <NavLink to="/focus" className={navLinkClass} data-tour="focus-sessions">
          <Target size={18} aria-hidden="true" />
          <span>Focus Sessions</span>
        </NavLink>
        <NavLink to="/analytics" className={navLinkClass}>
          <LineChart size={18} aria-hidden="true" />
          <span>Study Progress</span>
        </NavLink>

        {isHoliday && (
          <>
            <NavLink to="/applications" className={navLinkClass}>
              <Compass size={18} aria-hidden="true" />
              <span>Career Tracks</span>
            </NavLink>
            <NavLink to="/roadmaps" className={navLinkClass}>
              <Layers size={18} aria-hidden="true" />
              <span>My Roadmaps</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="mt-auto pt-6 border-t border-[var(--nav-border)] flex flex-col gap-3 text-sm">
        <InstallPWAButton />
        <NavLink to="/profile" className={navLinkClass}>
          <User size={18} aria-hidden="true" />
          <span>Profile</span>
        </NavLink>
        <div className="pt-1" data-tour="mode-toggle-sidebar">
          <StatusBadge />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
