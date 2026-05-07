import { NavLink } from "react-router-dom";
import { LayoutDashboard, Calendar, Target, BarChart3, Settings, CalendarCheck } from "lucide-react"; 
import "./Sidebar.css";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "active" : "";

const Sidebar = () => {
  return (
    <div className="sidebar">
      <h2 className="logo">FOUNDRY</h2>

      <nav>
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={18} style={{ marginRight: "8px" }} />
          Dashboard
        </NavLink>
        <NavLink to="/timetable" className={navLinkClass}>
          <Calendar size={18} style={{ marginRight: "8px" }} />
          Timetable
        </NavLink>
        <NavLink to="/focus" className={navLinkClass}>
          <Target size={18} style={{ marginRight: "8px" }} />
          Focus Sessions
        </NavLink>
        <NavLink to="/analytics" className={navLinkClass}>
          <BarChart3 size={18} style={{ marginRight: "8px" }} />
          Analytics
        </NavLink>
      </nav>

      <button className="focus-btn">Start Focus Session</button>

      <div className="bottom-links">
        <p>
            <Settings size={16}/>
            Settings
        </p>
        <p>
            <CalendarCheck size={16}/>
            Holiday Mode
        </p>
      </div>
    </div>
  );
};

export default Sidebar;
