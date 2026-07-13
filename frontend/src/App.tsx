import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import PrimaryButton from "./components/PrimaryButton";
import StatusBadge from "./components/StatusBadge";
import LearningPath from "./pages/LearningPath";
import Dashboard from "./pages/Dashboard";
import Timetable from "./pages/Timetable";
import FocusSessions from "./pages/FocusSessions";
import Analytics from "./pages/Analytics";
import Resources from "./pages/Resources";
import "./App.css";
import ChatWindow from "./components/ChatWindow";

function Layout() {
  return (
    <div className="app">
      <Navbar />
      <div className="main">
        <Sidebar />
        <div className="content">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/focus" element={<FocusSessions />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/learning" element={<LearningPath />} />
            <Route path="/resources" element={<Resources />} />
          </Routes>
          <PrimaryButton label="Click me" />
          <StatusBadge />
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