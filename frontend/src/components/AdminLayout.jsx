import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  AdminPanelSettingsOutlined,
  AssignmentOutlined,
  BusinessCenterOutlined,
  DarkModeOutlined,
  DashboardOutlined,
  LightModeOutlined,
  LogoutOutlined,
  MenuRounded,
  PeopleOutlineRounded,
} from "@mui/icons-material";
import BrandLogo from "./BrandLogo";
import { useThemeMode } from "../context/themeMode";

const DRAWER_WIDTH = 256;

function AdminLayout() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { mode, toggleMode } = useThemeMode();

  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  let adminUser;
  try {
    const stored = localStorage.getItem("adminUser");
    adminUser = stored ? JSON.parse(stored) : {};
  } catch {
    adminUser = {};
  }

  const menuItems = [
    { label: "Platform Overview", path: "/admin", icon: <DashboardOutlined /> },
    { label: "Users Directory", path: "/admin/users", icon: <PeopleOutlineRounded /> },
    { label: "Resumes Audit", path: "/admin/resumes", icon: <AssignmentOutlined /> },
    { label: "Jobs Monitor", path: "/admin/jobs", icon: <BusinessCenterOutlined /> },
  ];

  const currentItem = menuItems.find((i) => i.path === location.pathname);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    navigate("/login", { replace: true });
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
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ height: 72, px: 2.5 }}
      >
        <BrandLogo size={34} onClick={() => navigate("/admin")} />
        <Chip label="ADMIN" size="small" color="primary" />
      </Stack>

      <Divider />

      <Box sx={{ flex: 1, p: 1.5, overflowY: "auto" }}>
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
          Administration
        </Typography>

        <List disablePadding>
          {menuItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <ListItemButton
                key={item.path}
                selected={active}
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) setMobileOpen(false);
                }}
                sx={{
                  minHeight: 44,
                  mb: 0.5,
                  borderRadius: 2.5,
                  color: active ? "primary.main" : "text.secondary",
                  "&.Mui-selected": {
                    bgcolor: isDark
                      ? "rgba(99, 102, 241, 0.16)"
                      : "rgba(79, 70, 229, 0.09)",
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: {
                      sx: { fontSize: "0.89rem", fontWeight: active ? 700 : 500 },
                    },
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      <Divider />

      <Box sx={{ p: 1.5 }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{
            borderRadius: 2.5,
            color: "text.secondary",
            "&:hover": { color: "error.main", bgcolor: "rgba(239,68,68,0.08)" },
          }}
        >
          <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>
            <LogoutOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Sign Out"
            slotProps={{ primary: { sx: { fontSize: "0.89rem", fontWeight: 600 } } }}
          />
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
            width: DRAWER_WIDTH,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              borderRight: 1,
              borderColor: "divider",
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
          sx={{ "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}
        >
          {drawerContent}
        </Drawer>
      )}

      <Box sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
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
              <IconButton onClick={() => setMobileOpen(true)}>
                <MenuRounded />
              </IconButton>
            )}
            <Box>
              <Typography variant="h6" sx={{ fontSize: "1.02rem" }}>
                {currentItem?.label || "Admin Console"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Platform Operations &amp; Telemetry
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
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

            <Chip
              avatar={
                <Avatar sx={{ bgcolor: "primary.main" }}>
                  <AdminPanelSettingsOutlined sx={{ fontSize: 16, color: "#fff" }} />
                </Avatar>
              }
              label={adminUser?.email || "Admin"}
              variant="outlined"
            />
          </Box>
        </Box>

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

export default AdminLayout;
