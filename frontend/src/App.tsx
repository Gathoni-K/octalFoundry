import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import LearningPath from "./pages/LearningPath";
import Dashboard from "./pages/Dashboard";
import Timetable from "./pages/Timetable";
import FocusSessions from "./pages/FocusSessions";
import Analytics from "./pages/Analytics";
import Resources from "./pages/Resources";
// import AIReviewLab from "./pages/AIReviewLab";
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
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/focus" element={<FocusSessions />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/learning" element={<LearningPath />} />
            <Route path="/resources" element={<Resources />} />
            {/* <Route path="/review" element={<AIReviewLab />} /> */}
          </Routes>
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