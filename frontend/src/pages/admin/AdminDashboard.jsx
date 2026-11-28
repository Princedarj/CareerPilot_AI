import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import {
  AssignmentOutlined,
  BusinessCenterOutlined,
  PeopleOutlineRounded,
  RecordVoiceOverOutlined,
  RefreshRounded,
  TrendingUpRounded,
} from "@mui/icons-material";
import api from "../../services/api";

function AdminDashboard() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/admin/dashboard");
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admin telemetry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get("/admin/dashboard");
        if (active) setData(res.data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load admin telemetry.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.statistics || {};
  const breakdown = data?.jobStatusBreakdown || {};
  const totalJobs = Math.max(1, stats.totalJobs || 0);

  const cards = [
    {
      label: "Registered Job Seekers",
      value: stats.totalUsers ?? 0,
      sub: `${stats.totalAccounts ?? 0} total accounts`,
      icon: <PeopleOutlineRounded />,
      path: "/admin/users",
    },
    {
      label: "Uploaded Resumes",
      value: stats.totalResumes ?? 0,
      sub: `Avg ATS Score: ${stats.avgScore ?? 0}/100`,
      icon: <AssignmentOutlined />,
      path: "/admin/resumes",
    },
    {
      label: "Tracked Applications",
      value: stats.totalJobs ?? 0,
      sub: "Across all platform users",
      icon: <BusinessCenterOutlined />,
      path: "/admin/jobs",
    },
    {
      label: "Scheduled Interviews",
      value: stats.totalInterviews ?? 0,
      sub: "Active interview records",
      icon: <RecordVoiceOverOutlined />,
      path: "/admin/jobs",
    },
  ];

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3.5 }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            Platform Overview
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Live MongoDB metrics across users, resumes, and job pipelines.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<RefreshRounded />}
          onClick={loadDashboard}
          disabled={loading}
        >
          Refresh Metrics
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2.5 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 3.5 }}>
        {cards.map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              onClick={() => navigate(c.path)}
              sx={{
                cursor: "pointer",
                "&:hover": { borderColor: "primary.main" },
              }}
            >
              <CardContent sx={{ p: 2.8 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={600}>
                    {c.label}
                  </Typography>
                  <Box
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: isDark ? "rgba(99,102,241,0.16)" : "rgba(79,70,229,0.09)",
                      color: "primary.main",
                    }}
                  >
                    {c.icon}
                  </Box>
                </Stack>
                <Typography className="mono-num" variant="h4" sx={{ mb: 0.4 }}>
                  {loading ? "…" : c.value}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {c.sub}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2.5 }}>
                <TrendingUpRounded color="primary" />
                <Typography variant="h6">Global Application Funnel</Typography>
              </Stack>

              <Stack spacing={2}>
                {["Saved", "Applied", "Interview", "Offer", "Rejected"].map((stage) => {
                  const count = breakdown[stage] || 0;
                  const pct = Math.round((count / totalJobs) * 100);
                  return (
                    <Box key={stage}>
                      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {stage}
                        </Typography>
                        <Typography className="mono-num" variant="body2" color="text.secondary">
                          {count} ({pct}%)
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{ height: 9, borderRadius: 999 }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2 }}
              >
                <Typography variant="h6">Recent Signups</Typography>
                <Button size="small" onClick={() => navigate("/admin/users")}>
                  All Users
                </Button>
              </Stack>

              <Stack spacing={1.2}>
                {(data?.recentUsers || []).map((u) => (
                  <Stack
                    key={u._id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{
                      p: 1.5,
                      borderRadius: 2.5,
                      border: 1,
                      borderColor: "divider",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" fontWeight={700} noWrap>
                        {u.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {u.email}
                      </Typography>
                    </Box>
                    <Chip
                      label={u.role}
                      size="small"
                      color={u.role === "admin" ? "primary" : "default"}
                      variant="outlined"
                    />
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default AdminDashboard;
