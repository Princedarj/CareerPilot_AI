import { Suspense, lazy } from "react";
import { Box, CircularProgress } from "@mui/material";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import {
  clearAdminSession,
  clearUserSession,
  getValidAdminSession,
  getValidUserSession,
} from "./utils/authSession";

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));

const DashboardLayout = lazy(() => import("./components/DashboardLayout"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ResumeAnalyzer = lazy(() => import("./pages/ResumeAnalyzer"));
const JobTracker = lazy(() => import("./pages/JobTracker"));
const Interviews = lazy(() => import("./pages/Interviews"));
const AIAssistant = lazy(() => import("./pages/AIAssistant"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Settings = lazy(() => import("./pages/Settings"));

const AdminLayout = lazy(() => import("./components/AdminLayout"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminResumes = lazy(() => import("./pages/admin/AdminResumes"));
const AdminJobs = lazy(() => import("./pages/admin/AdminJobs"));

function RouteFallback() {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
      }}
    >
      <CircularProgress />
    </Box>
  );
}

function UserGuard() {
  const location = useLocation();
  const session = getValidUserSession();

  if (!session) {
    clearUserSession();
    return <Navigate to="/user-login" state={{ from: location.pathname }} replace />;
  }
  return <Outlet />;
}

function AdminGuard() {
  const location = useLocation();
  const session = getValidAdminSession();

  if (!session) {
    clearAdminSession();
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <Outlet />;
}

function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/user-login" element={<Login userOnly />} />
        <Route path="/register" element={<Register />} />

        <Route element={<UserGuard />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/resume-analyzer" element={<ResumeAnalyzer />} />
            <Route path="/job-tracker" element={<JobTracker />} />
            <Route path="/interviews" element={<Interviews />} />
            <Route path="/ai-assistant" element={<AIAssistant />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route element={<AdminGuard />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/resumes" element={<AdminResumes />} />
            <Route path="/admin/jobs" element={<AdminJobs />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
