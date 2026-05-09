
import { Bell, User, Search } from "lucide-react";
import { NavLink } from "react-router-dom";
import useModeStore from "./useModeStore";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? "text-white bg-orange-500 font-semibold px-3 py-2 rounded-md"
    : "text-gray-300 hover:text-white hover:bg-white/10 px-3 py-2 rounded-md transition";

const Navbar = () => {
  const { mode, toggleMode } = useModeStore();

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 py-3 bg-gray-900 text-white shadow-md">
      {/* LEFT: Brand + Links */}
      <div className="flex items-center">
        <h1 className="text-xl font-bold mr-8">Foundary</h1>
        <ul className="flex gap-6 list-none">
          <li><NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink></li>
          <li><NavLink to="/timetable" className={navLinkClass}>Timetable</NavLink></li>
          <li><NavLink to="/focus" className={navLinkClass}>Focus Sessions</NavLink></li>
          <li><NavLink to="/analytics" className={navLinkClass}>Analytics</NavLink></li>
        </ul>
      </div>

      {/* RIGHT: Search + Toggle + Icons */}
      <div className="flex items-center gap-4">
        <div className="flex items-center border border-gray-300 rounded-md bg-white text-black px-2 py-1">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search resources..."
            className="ml-2 border-none outline-none bg-transparent"
          />
        </div>

        <button
          className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-md"
          onClick={toggleMode}
        >
          {mode === "Academic" ? "Switch to Holiday" : "Switch to Academic"}
        </button>

        <button className="text-white hover:text-orange-400">
          <Bell size={18} />
        </button>

        <div className="text-white">
          <User size={18} />
        </div>
      </div>
    </div>


  );
};

export default Navbar;
