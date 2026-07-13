import { NavLink } from "react-router-dom";
import { LayoutDashboard, Calendar, Target, BarChart3, Settings, CalendarCheck, Folder } from "lucide-react"; 

const Sidebar = () => {
  return (
    <div className="w-64 bg-[var(--card-bg)] text-[var(--text-app)] p-6 flex flex-col border-r border-[var(--nav-border)] transition-colors duration-300">
      <h2 className="logo mb-10 text-2xl font-extrabold tracking-tight text-primary">FOUNDRY</h2>

      <nav className="flex flex-col gap-2">
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => 
            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
              isActive 
                ? "bg-primary text-white shadow-lg shadow-primary/20" 
                : "opacity-70 hover:opacity-100 hover:bg-primary/10 hover:text-primary"
            }`
          }
        >
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>
        <NavLink 
          to="/timetable" 
          className={({ isActive }) => 
            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
              isActive 
                ? "bg-primary text-white shadow-lg shadow-primary/20" 
                : "opacity-70 hover:opacity-100 hover:bg-primary/10 hover:text-primary"
            }`
          }
        >
          <Calendar size={18} />
          Timetable
        </NavLink>
        <NavLink 
          to="/resources" 
          className={({ isActive }) => 
            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
              isActive 
                ? "bg-primary text-white shadow-lg shadow-primary/20" 
                : "opacity-70 hover:opacity-100 hover:bg-primary/10 hover:text-primary"
            }`
          }
        >
          <Folder size={18} />
          Resources
        </NavLink>
        <NavLink 
          to="/focus" 
          className={({ isActive }) => 
            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
              isActive 
                ? "bg-primary text-white shadow-lg shadow-primary/20" 
                : "opacity-70 hover:opacity-100 hover:bg-primary/10 hover:text-primary"
            }`
          }
        >
          <Target size={18} />
          Focus Sessions
        </NavLink>
        <NavLink 
          to="/analytics" 
          className={({ isActive }) => 
            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
              isActive 
                ? "bg-primary text-white shadow-lg shadow-primary/20" 
                : "opacity-70 hover:opacity-100 hover:bg-primary/10 hover:text-primary"
            }`
          }
        >
          <BarChart3 size={18} />
          Analytics
        </NavLink>
      </nav>

      <button className="mt-10 p-3 bg-tertiary text-white rounded-xl font-bold transition-all hover:translate-y-[-2px] hover:shadow-lg hover:shadow-tertiary/20 active:scale-95">
        Start Focus Session
      </button>

      <div className="mt-auto pt-6 flex flex-col gap-4 text-sm opacity-60">
        <div className="flex items-center gap-3 cursor-pointer hover:opacity-100 transition-opacity">
            <Settings size={16}/>
            <span>Settings</span>
        </div>
        <div className="flex items-center gap-3 cursor-pointer hover:opacity-100 transition-opacity">
            <CalendarCheck size={16}/>
            <span>Holiday Mode</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
