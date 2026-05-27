import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
// import PrimaryButton from "./components/PrimaryButton";
// import StatusBadge from "./components/StatusBadge";
import LearningPath from "./pages/LearningPath";
import Dashboard from "./pages/Dashboard";
import Timetable from "./pages/Timetable";
import FocusSessions from "./pages/FocusSessions";
import Analytics from "./pages/Analytics";
import "./App.css";
import ChatWindow from "./components/ChatWindow";

function Layout() {
  return (
    <div className="flex flex-col h-screen">
      {/* Navbar fixed at the top */}
      <Navbar />

      {/* Main area: Sidebar + Content side by side */}
      <div className="flex flex-1 pt-16"> 
        {/* pt-16 pushes content below the fixed Navbar (height ~64px) */}
        <Sidebar />

        <div className="flex-1 bg-gray-100 p-6 overflow-y-auto">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/focus" element={<FocusSessions />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/learning" element={<LearningPath />} />
          </Routes>

          {/* Example components always visible
          <PrimaryButton label="Click me" />
          <StatusBadge /> */}
        </div>
      </div>

       <ChatWindow />
       
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
