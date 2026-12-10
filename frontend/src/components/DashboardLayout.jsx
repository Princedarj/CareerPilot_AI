import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Popover,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  AddRounded,
  AnalyticsOutlined,
  AssignmentOutlined,
  AutoAwesomeOutlined,
  BusinessCenterOutlined,
  ChevronLeftRounded,
  ChevronRightRounded,
  DarkModeOutlined,
  DashboardOutlined,
  LightModeOutlined,
  LogoutOutlined,
  MenuRounded,
  NotificationsNoneRounded,
  RecordVoiceOverOutlined,
  SettingsOutlined,
} from "@mui/icons-material";
import BrandLogo from "./BrandLogo";
import { useThemeMode } from "../context/themeMode";
import api from "../services/api";

const EXPANDED_WIDTH = 256;
const COLLAPSED_WIDTH = 78;

function DashboardLayout() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { mode, toggleMode } = useThemeMode();

  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [upcomingInterviews, setUpcomingInterviews] = useState([]);
  const [dueSoonCount, setDueSoonCount] = useState(0);
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [profileAnchor, setProfileAnchor] = useState(null);

  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("userUser");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    let active = true;
    const syncHeaderData = async () => {
      try {
        const [meRes, remRes] = await Promise.allSettled([
          api.get("/auth/me"),
          api.get("/interviews/reminders"),
        ]);
        if (!active) return;

        if (meRes.status === "fulfilled" && meRes.value.data?.user) {
          setUser(meRes.value.data.user);
          localStorage.setItem("userUser", JSON.stringify(meRes.value.data.user));
        }

        if (remRes.status === "fulfilled") {
          const nextUpcoming = remRes.value.data?.upcoming || [];
          const dueSoonList = remRes.value.data?.dueSoon || [];
          setUpcomingInterviews(nextUpcoming);
          setDueSoonCount(remRes.value.data?.dueSoonCount || 0);

          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            const twoHoursMs = 2 * 60 * 60 * 1000;
            const nowMs = Date.now();
            for (const iv of dueSoonList) {
              const diff = new Date(iv.interviewDate).getTime() - nowMs;
              const key = `cp_notified_${iv._id}`;
              if (diff >= 0 && diff <= twoHoursMs && !sessionStorage.getItem(key)) {
                sessionStorage.setItem(key, "1");
                new Notification(`Upcoming Interview: ${iv.company}`, {
                  body: `${iv.jobTitle} (${iv.interviewType}) at ${new Date(
                    iv.interviewDate
                  ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
                });
              }
            }
          }
        }
      } catch {
        // Non-blocking background sync
      }
    };
    syncHeaderData();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: <DashboardOutlined /> },
    { label: "Resume Studio", path: "/resume-analyzer", icon: <AssignmentOutlined /> },
    { label: "Job Tracker", path: "/job-tracker", icon: <BusinessCenterOutlined /> },
    { label: "Interviews", path: "/interviews", icon: <RecordVoiceOverOutlined /> },
    { label: "AI Copilot", path: "/ai-assistant", icon: <AutoAwesomeOutlined /> },
    { label: "Analytics", path: "/analytics", icon: <AnalyticsOutlined /> },
    { label: "Settings", path: "/settings", icon: <SettingsOutlined /> },
  ];

  const currentPage = menuItems.find((m) => m.path === location.pathname);
  const drawerWidth = collapsed && !isMobile ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  const handleNav = (path) => {
    navigate(path);
    if (isMobile) setMobileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("userToken");
    localStorage.removeItem("userUser");
    navigate("/user-login", { replace: true });
  };

  const drawerContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.paper",
      }}
    >
      {/* Brand Row */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent={collapsed && !isMobile ? "center" : "space-between"}
        sx={{ height: 72, px: collapsed && !isMobile ? 1 : 2.5, flexShrink: 0 }}
      >
        {collapsed && !isMobile ? (
          <Box
            onClick={() => navigate("/dashboard")}
            sx={{
              width: 38,
              height: 38,
              borderRadius: "11px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, #4F46E5 0%, #06B6D4 100%)",
              color: "#fff",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            C
          </Box>
        ) : (
          <BrandLogo size={34} showSubtitle onClick={() => navigate("/dashboard")} />
        )}

        {!isMobile && !collapsed && (
          <IconButton
            size="small"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            sx={{ color: "text.secondary" }}
          >
            <ChevronLeftRounded fontSize="small" />
          </IconButton>
        )}
      </Stack>

      <Divider />

      {/* Nav List */}
      <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 2 }}>
        {!collapsed && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              px: 1.5,
              mb: 1,
              display: "block",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              fontSize: "0.68rem",
            }}
          >
            Workspace
          </Typography>
        )}

        <List disablePadding>
          {menuItems.map((item) => {
            const active = location.pathname === item.path;
            const btn = (
              <ListItemButton
                key={item.path}
                selected={active}
                onClick={() => handleNav(item.path)}
                sx={{
                  minHeight: 44,
                  mb: 0.5,
                  px: collapsed && !isMobile ? 1.5 : 1.8,
                  justifyContent: collapsed && !isMobile ? "center" : "flex-start",
                  borderRadius: 2.5,
                  color: active ? "primary.main" : "text.secondary",
                  "&.Mui-selected": {
                    bgcolor: isDark
                      ? "rgba(99, 102, 241, 0.16)"
                      : "rgba(79, 70, 229, 0.09)",
                    color: "primary.main",
                  },
                  "&.Mui-selected:hover": {
                    bgcolor: isDark
                      ? "rgba(99, 102, 241, 0.22)"
                      : "rgba(79, 70, 229, 0.13)",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: collapsed && !isMobile ? 0 : 38,
                    color: "inherit",
                    justifyContent: "center",
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {(!collapsed || isMobile) && (
                  <ListItemText
                    primary={item.label}
                    slotProps={{
                      primary: {
                        sx: {
                          fontSize: "0.89rem",
                          fontWeight: active ? 700 : 500,
                        },
                      },
                    }}
                  />
                )}
              </ListItemButton>
            );

            return collapsed && !isMobile ? (
              <Tooltip key={item.path} title={item.label} placement="right">
                {btn}
              </Tooltip>
            ) : (
              btn
            );
          })}
        </List>
      </Box>

      {!isMobile && collapsed && (
        <Box sx={{ p: 1.5, textAlign: "center" }}>
          <IconButton
            size="small"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            sx={{ border: 1, borderColor: "divider", borderRadius: 2 }}
          >
            <ChevronRightRounded fontSize="small" />
          </IconButton>
        </Box>
      )}

      <Divider />

      {/* Bottom User Card */}
      <Box sx={{ p: 1.5 }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{
            minHeight: 44,
            borderRadius: 2.5,
            justifyContent: collapsed && !isMobile ? "center" : "flex-start",
            color: "text.secondary",
            "&:hover": {
              color: "error.main",
              bgcolor: "rgba(239, 68, 68, 0.08)",
            },
          }}
        >
          <ListItemIcon
            sx={{
              minWidth: collapsed && !isMobile ? 0 : 38,
              color: "inherit",
              justifyContent: "center",
            }}
          >
            <LogoutOutlined fontSize="small" />
          </ListItemIcon>
          {(!collapsed || isMobile) && (
            <ListItemText
              primary="Sign Out"
              slotProps={{ primary: { sx: { fontSize: "0.89rem", fontWeight: 600 } } }}
            />
          )}
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      {!isMobile ? (
        <Drawer
          variant="permanent"
          sx={{
            width: drawerWidth,
            flexShrink: 0,
            transition: "width 0.2s ease",
            "& .MuiDrawer-paper": {
              width: drawerWidth,
              boxSizing: "border-box",
              borderRight: 1,
              borderColor: "divider",
              transition: "width 0.2s ease",
              overflowX: "hidden",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      ) : (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            "& .MuiDrawer-paper": {
              width: EXPANDED_WIDTH,
              boxSizing: "border-box",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      <Box sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* Topbar */}
        <Box
          component="header"
          sx={{
            height: 72,
            px: { xs: 2, sm: 3.5 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 40,
            backdropFilter: "blur(12px)",
            bgcolor: isDark ? "rgba(17, 24, 39, 0.85)" : "rgba(255, 255, 255, 0.88)",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            {isMobile && (
              <IconButton onClick={() => setMobileOpen(true)} aria-label="Open menu">
                <MenuRounded />
              </IconButton>
            )}
            <Box>
              <Typography variant="h6" sx={{ fontSize: "1.02rem", lineHeight: 1.2 }}>
                {currentPage?.label || "Workspace"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user?.targetRole ? `Target: ${user.targetRole}` : "CareerPilot AI Workspace"}
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddRounded />}
              onClick={() => navigate("/job-tracker", { state: { openNewJob: true } })}
              sx={{ display: { xs: "none", sm: "inline-flex" }, px: 1.8 }}
            >
              Add Job
            </Button>

            <Tooltip title="Upcoming Interviews & 48h Reminders">
              <IconButton
                onClick={(e) => setNotifAnchor(e.currentTarget)}
                sx={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "10px",
                }}
              >
                <Badge
                  badgeContent={dueSoonCount > 0 ? dueSoonCount : upcomingInterviews.length}
                  color={dueSoonCount > 0 ? "warning" : "primary"}
                >
                  <NotificationsNoneRounded fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
              <IconButton
                onClick={toggleMode}
                sx={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "10px",
                }}
              >
                {mode === "dark" ? (
                  <LightModeOutlined fontSize="small" />
                ) : (
                  <DarkModeOutlined fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            <IconButton onClick={(e) => setProfileAnchor(e.currentTarget)} sx={{ p: 0.4 }}>
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  background: "linear-gradient(135deg, #4F46E5, #06B6D4)",
                }}
              >
                {(user?.name || "U").charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
          </Box>
        </Box>

        {/* Notifications Popover */}
        <Popover
          open={Boolean(notifAnchor)}
          anchorEl={notifAnchor}
          onClose={() => setNotifAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{
            paper: { sx: { width: 320, p: 2, mt: 1, border: 1, borderColor: "divider" } },
          }}
        >
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
            Upcoming Interviews
          </Typography>
          <Divider sx={{ mb: 1.5 }} />
          {upcomingInterviews.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
              No upcoming interviews scheduled.
            </Typography>
          ) : (
            <Stack spacing={1.2}>
              {upcomingInterviews.map((item) => (
                <Box
                  key={item._id}
                  onClick={() => {
                    setNotifAnchor(null);
                    navigate("/interviews");
                  }}
                  sx={{
                    p: 1.2,
                    borderRadius: 2,
                    border: 1,
                    borderColor: "divider",
                    cursor: "pointer",
                    "&:hover": { borderColor: "primary.main" },
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle2" fontWeight={700}>
                      {item.company} — {item.jobTitle}
                    </Typography>
                    {new Date(item.interviewDate) - new Date() <= 48 * 60 * 60 * 1000 && (
                      <Chip label="Due Soon" size="small" color="warning" sx={{ height: 20, fontSize: "0.68rem" }} />
                    )}
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(item.interviewDate).toLocaleString()} · {item.interviewType}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Popover>

        {/* Profile Menu */}
        <Menu
          anchorEl={profileAnchor}
          open={Boolean(profileAnchor)}
          onClose={() => setProfileAnchor(null)}
          transformOrigin={{ horizontal: "right", vertical: "top" }}
          anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="subtitle2" fontWeight={700}>
              {user?.name || "Job Seeker"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user?.email || ""}
            </Typography>
          </Box>
          <Divider />
          <MenuItem
            onClick={() => {
              setProfileAnchor(null);
              navigate("/settings");
            }}
          >
            Account Settings
          </MenuItem>
          <MenuItem
            onClick={() => {
              setProfileAnchor(null);
              handleLogout();
            }}
            sx={{ color: "error.main" }}
          >
            Sign Out
          </MenuItem>
        </Menu>

        {/* Main Content */}
        <Box
          component="main"
          sx={{
            flex: 1,
            p: { xs: 2, sm: 3.5 },
            maxWidth: 1520,
            width: "100%",
            mx: "auto",
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

export default DashboardLayout;
