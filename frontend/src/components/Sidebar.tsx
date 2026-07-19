import { NavLink } from "react-router-dom";
import { LayoutDashboard, Calendar, Target, BarChart3, Settings, CalendarCheck, Folder, FlaskConical } from "lucide-react";
import { useModeStore } from "./useModeStore";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
    isActive
      ? "bg-primary text-white shadow-lg shadow-primary/20"
      : "opacity-70 hover:opacity-100 hover:bg-primary/10 hover:text-primary"
  }`

const Sidebar = () => {
  const { mode, toggleMode } = useModeStore()

  return (
    <div className="w-64 bg-[var(--card-bg)] text-[var(--text-app)] p-6 flex flex-col border-r border-[var(--nav-border)] transition-colors duration-300 h-full overflow-y-auto">
      <h2 className="logo mb-10 text-2xl font-extrabold tracking-tight text-primary">FOUNDRY</h2>

      <nav className="flex flex-col gap-2">
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>
        <NavLink to="/timetable" className={navLinkClass}>
          <Calendar size={18} />
          Timetable
        </NavLink>
        <NavLink to="/resources" className={navLinkClass}>
          <Folder size={18} />
          Resources
        </NavLink>
        <NavLink to="/focus" className={navLinkClass}>
          <Target size={18} />
          Focus Sessions
        </NavLink>
        <NavLink to="/analytics" className={navLinkClass}>
          <BarChart3 size={18} />
          Analytics
        </NavLink>
        <NavLink to="/review" className={navLinkClass}>
          <FlaskConical size={18} />
          AI Review
        </NavLink>
      </nav>

      <button className="mt-10 p-3 bg-tertiary text-white rounded-xl font-bold transition-all hover:translate-y-[-2px] hover:shadow-lg hover:shadow-tertiary/20 active:scale-95">
        Start Focus Session
      </button>

      <div className="mt-auto pt-6 flex flex-col gap-4 text-sm">
        <div className="flex items-center gap-3 cursor-pointer opacity-60 hover:opacity-100 transition-opacity">
          <Settings size={16} />
          <span>Settings</span>
        </div>
        <div
          onClick={toggleMode}
          className="flex items-center gap-3 cursor-pointer transition-all hover:opacity-100 opacity-80 hover:text-primary"
        >
          <CalendarCheck size={16} />
          <div className="flex bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-full p-0.5 text-[10px] font-bold">
            <span className={`px-2 py-0.5 rounded-full transition-all ${
              mode === 'Semester' ? 'bg-primary text-white' : 'text-[var(--text-app)]/40'
            }`}>
              Semester
            </span>
            <span className={`px-2 py-0.5 rounded-full transition-all ${
              mode === 'Holiday' ? 'bg-tertiary text-white' : 'text-[var(--text-app)]/40'
            }`}>
              Holiday
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;