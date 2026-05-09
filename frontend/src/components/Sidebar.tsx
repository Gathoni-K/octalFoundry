import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Target,
  BarChart3,
  Settings,
  CalendarCheck,
} from "lucide-react";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? "flex items-center gap-2 text-white bg-orange-500 font-semibold px-3 py-2 rounded-md"
    : "flex items-center gap-2 text-gray-300 hover:text-white hover:bg-white/10 px-3 py-2 rounded-md transition";

const Sidebar = () => {
  return (
    <div className="w-64 bg-gray-900 text-white p-5 flex flex-col">
      <h2 className="mb-8 text-xl font-bold">FOUNDRY</h2>

      <nav className="flex flex-col gap-4">
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>
        <NavLink to="/timetable" className={navLinkClass}>
          <Calendar size={18} />
          Timetable
        </NavLink>
        <NavLink to="/focus" className={navLinkClass}>
          <Target size={18} />
          Focus Sessions
        </NavLink>
        <NavLink to="/analytics" className={navLinkClass}>
          <BarChart3 size={18} />
          Analytics
        </NavLink>
        <NavLink to="/learning" className={navLinkClass}>
          <Calendar size={18} />
          Learning Path
        </NavLink>
      </nav>

      <button className="mt-8 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg cursor-pointer">
        Start Focus Session
      </button>

      <div className="mt-auto pt-6 flex flex-col gap-4 text-sm opacity-60">
        <div className="flex items-center gap-3 cursor-pointer hover:opacity-100 transition-opacity">
          <Settings size={16} />
          <span>Settings</span>
        </div>
        <div className="flex items-center gap-3 cursor-pointer hover:opacity-100 transition-opacity">
          <CalendarCheck size={16} />
          <span>Holiday Mode</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
