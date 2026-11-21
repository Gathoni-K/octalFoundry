import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Target,
  Settings,
  Folder,
  Compass,
  Layers,
} from "lucide-react";
import StatusBadge from "./StatusBadge";
import { useModeStore } from "./useModeStore";
import InstallPWAButton from "./InstallPWAButton";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
    isActive
      ? "bg-primary text-white shadow-lg shadow-primary/20"
      : "opacity-70 hover:opacity-100 hover:bg-primary/10 hover:text-primary"
  }`;

const Sidebar = () => {
  const mode = useModeStore((state) => state.mode);
  const isHoliday = mode === "Holiday";

  return (
    <aside className="hidden md:flex w-64 shrink-0 bg-[var(--card-bg)] text-[var(--text-app)] p-6 flex-col border-r border-[var(--nav-border)] transition-colors duration-300 h-full overflow-y-auto">
      <h2 className="logo mb-10 text-2xl font-extrabold tracking-tight text-primary">FOUNDRY</h2>

      <nav className="flex flex-col gap-2">
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>
        <NavLink to="/timetable" className={navLinkClass} data-tour="timetable">
          <Calendar size={18} />
          Timetable
        </NavLink>
        <NavLink to="/resources" className={navLinkClass}>
          <Folder size={18} />
          Resources
        </NavLink>
        <NavLink to="/focus" className={navLinkClass} data-tour="focus-sessions">
          <Target size={18} />
          Focus Sessions
        </NavLink>

        {/* Explore Applications and My Roadmaps are only available in Holiday Mode */}
        {isHoliday && (
          <>
            <NavLink to="/applications" className={navLinkClass}>
              <Compass size={18} />
              Explore Applications
            </NavLink>
            <NavLink to="/roadmaps" className={navLinkClass}>
              <Layers size={18} />
              My Roadmaps
            </NavLink>
          </>
        )}
      </nav>

      <button 
      type="button"
      className="mt-10 p-3 bg-tertiary text-white rounded-xl font-bold transition-all hover:translate-y-[-2px] hover:shadow-lg hover:shadow-tertiary/20 active:scale-95">
        Start Focus Session
      </button>

      <div className="mt-auto pt-6 flex flex-col gap-4 text-sm">
        <InstallPWAButton />
        <div className="flex items-center gap-3 cursor-pointer opacity-60 hover:opacity-100 transition-opacity">
          <Settings size={16} />
          <span>Settings</span>
        </div>
        <div className="flex items-center gap-3 opacity-80" data-tour="mode-toggle">
          <StatusBadge />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
