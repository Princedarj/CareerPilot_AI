import { useCallback, useEffect, useMemo, useState } from "react";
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
  Skeleton,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import {
  ArrowForwardRounded,
  AssignmentOutlined,
  AutoAwesomeOutlined,
  BusinessCenterOutlined,
  OpenInNewRounded,
  RecordVoiceOverOutlined,
  RefreshRounded,
  TrendingUpRounded,
} from "@mui/icons-material";
import api from "../services/api";
import ScoreRing from "../components/ScoreRing";

const STATUS_COLORS = {
  Saved: "default",
  Applied: "primary",
  Interview: "warning",
  Offer: "success",
  Rejected: "error",
};

function Dashboard() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("userUser");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const [jobs, setJobs] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState("");

  const fetchWorkspaceData = useCallback(async () => {
    const [meRes, jobsRes, intRes, resumeRes] = await Promise.allSettled([
      api.get("/auth/me"),
      api.get("/jobs"),
      api.get("/interviews"),
      api.get("/resume/current"),
    ]);

    const issues = [];
    let nextUser = null;
    let nextJobs = null;
    let nextInterviews = null;
    let nextResume = undefined;

    if (meRes.status === "fulfilled" && meRes.value.data?.user) {
      nextUser = meRes.value.data.user;
      localStorage.setItem("userUser", JSON.stringify(nextUser));
    }

    if (jobsRes.status === "fulfilled") {
      nextJobs = Array.isArray(jobsRes.value.data)
        ? jobsRes.value.data
        : jobsRes.value.data?.jobs || [];
    } else {
      issues.push("Job pipeline");
    }

    if (intRes.status === "fulfilled") {
      nextInterviews = Array.isArray(intRes.value.data)
        ? intRes.value.data
        : intRes.value.data?.interviews || [];
    } else {
      issues.push("Interviews");
    }

    if (resumeRes.status === "fulfilled") {
      nextResume = resumeRes.value.data?.resume || null;
    } else if (resumeRes.reason?.response?.status === 404) {
      nextResume = null;
    } else {
      issues.push("Resume profile");
    }

    return { nextUser, nextJobs, nextInterviews, nextResume, issues };
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setWarning("");
    const res = await fetchWorkspaceData();
    if (res.nextUser) setUser(res.nextUser);
    if (res.nextJobs) setJobs(res.nextJobs);
    if (res.nextInterviews) setInterviews(res.nextInterviews);
    if (res.nextResume !== undefined) setResume(res.nextResume);
    if (res.issues.length > 0) {
      setWarning(
        `Could not load: ${res.issues.join(", ")}. Make sure backend & MongoDB are running.`
      );
    }
    setLoading(false);
  }, [fetchWorkspaceData]);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetchWorkspaceData();
      if (!active) return;
      if (res.nextUser) setUser(res.nextUser);
      if (res.nextJobs) setJobs(res.nextJobs);
      if (res.nextInterviews) setInterviews(res.nextInterviews);
      if (res.nextResume !== undefined) setResume(res.nextResume);
      if (res.issues.length > 0) {
        setWarning(
          `Could not load: ${res.issues.join(", ")}. Make sure backend & MongoDB are running.`
        );
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [fetchWorkspaceData]);

  const metrics = useMemo(() => {
    const activeJobs = jobs.filter((j) =>
      ["Saved", "Applied", "Interview"].includes(j.status)
    ).length;
    const interviewStageOrOffer = jobs.filter((j) =>
      ["Interview", "Offer"].includes(j.status)
    ).length;
    const conversionRate =
      jobs.length > 0 ? Math.round((interviewStageOrOffer / jobs.length) * 100) : 0;

    const now = new Date();
    const upcoming = interviews
      .filter((i) => i.status === "Scheduled" && new Date(i.interviewDate) >= now)
      .sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate));

    const stageCounts = {
      Saved: jobs.filter((j) => j.status === "Saved").length,
      Applied: jobs.filter((j) => j.status === "Applied").length,
      Interview: jobs.filter((j) => j.status === "Interview").length,
      Offer: jobs.filter((j) => j.status === "Offer").length,
      Rejected: jobs.filter((j) => j.status === "Rejected").length,
    };

    return {
      totalJobs: jobs.length,
      activeJobs,
      conversionRate,
      upcoming,
      stageCounts,
    };
  }, [jobs, interviews]);

  const kpis = [
    {
      label: "Tracked Applications",
      value: metrics.totalJobs,
      sub: `${metrics.activeJobs} active in pipeline`,
      icon: <BusinessCenterOutlined />,
      color: "#4F46E5",
      path: "/job-tracker",
    },
    {
      label: "Upcoming Interviews",
      value: metrics.upcoming.length,
      sub: `${interviews.length} total scheduled`,
      icon: <RecordVoiceOverOutlined />,
      color: "#06B6D4",
      path: "/interviews",
    },
    {
      label: "ATS Resume Score",
      value: resume?.score ? `${resume.score}/100` : "—",
      sub: resume ? `${resume.atsCompatibility} compatibility` : "Upload resume to audit",
      icon: <AssignmentOutlined />,
      color: "#10B981",
      path: "/resume-analyzer",
    },
    {
      label: "Interview Conversion",
      value: `${metrics.conversionRate}%`,
      sub: "Applications reaching interview/offer",
      icon: <TrendingUpRounded />,
      color: "#F59E0B",
      path: "/analytics",
    },
  ];

  return (
    <Box>
      {/* Welcome Banner */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3.5 }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.6 }}>
            Welcome back, {user?.name ? user.name.split(" ")[0] : "there"}
          </Typography>
          <Typography color="text.secondary" variant="body2">
            Here is your live career command center synced with MongoDB.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.2}>
          <Button
            variant="outlined"
            startIcon={<RefreshRounded />}
            onClick={loadWorkspace}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<AutoAwesomeOutlined />}
            onClick={() => navigate("/resume-analyzer")}
          >
            Open Resume Studio
          </Button>
        </Stack>
      </Stack>

      {warning && (
        <Alert severity="warning" onClose={() => setWarning("")} sx={{ mb: 3, borderRadius: 2.5 }}>
          {warning}
        </Alert>
      )}

      {/* KPI Row */}
      <Grid container spacing={2.5} sx={{ mb: 3.5 }}>
        {kpis.map((item) => (
          <Grid key={item.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              onClick={() => navigate(item.path)}
              sx={{
                cursor: "pointer",
                height: "100%",
                transition: "transform 0.18s ease, border-color 0.18s ease",
                "&:hover": {
                  transform: "translateY(-3px)",
                  borderColor: "primary.main",
                },
              }}
            >
              <CardContent sx={{ p: 2.8 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={600}>
                    {item.label}
                  </Typography>
                  <Box
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: 2.2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: `${item.color}18`,
                      color: item.color,
                    }}
                  >
                    {item.icon}
                  </Box>
                </Stack>

                {loading ? (
                  <Skeleton width={90} height={42} />
                ) : (
                  <Typography className="mono-num" variant="h4" sx={{ mb: 0.5 }}>
                    {item.value}
                  </Typography>
                )}

                <Typography variant="caption" color="text.secondary">
                  {item.sub}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Main Bento Grid */}
      <Grid container spacing={2.5}>
        {/* Left: Application Pipeline Funnel + Recent Jobs */}
        <Grid size={{ xs: 12, lg: 7 }}>
          <Stack spacing={2.5}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2.5 }}
                >
                  <Box>
                    <Typography variant="h6">Application Pipeline</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Distribution across your current hiring stages
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    endIcon={<ArrowForwardRounded />}
                    onClick={() => navigate("/job-tracker")}
                  >
                    Open Kanban
                  </Button>
                </Stack>

                <Stack spacing={1.8}>
                  {Object.entries(metrics.stageCounts).map(([stage, count]) => {
                    const pct =
                      metrics.totalJobs > 0 ? Math.round((count / metrics.totalJobs) * 100) : 0;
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
                          color={STATUS_COLORS[stage] === "default" ? "inherit" : STATUS_COLORS[stage]}
                          sx={{
                            height: 8,
                            borderRadius: 999,
                            bgcolor: isDark
                              ? "rgba(148, 163, 184, 0.12)"
                              : "rgba(15, 23, 42, 0.06)",
                          }}
                        />
                      </Box>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography variant="h6">Recent Applications</Typography>
                  <Button size="small" onClick={() => navigate("/job-tracker")}>
                    View All
                  </Button>
                </Stack>

                {loading ? (
                  <Stack spacing={1.5}>
                    <Skeleton height={52} />
                    <Skeleton height={52} />
                  </Stack>
                ) : jobs.length === 0 ? (
                  <Box
                    sx={{
                      p: 3,
                      textAlign: "center",
                      borderRadius: 3,
                      border: 1,
                      borderStyle: "dashed",
                      borderColor: "divider",
                    }}
                  >
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      No applications tracked yet. Add your first target company to get started.
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => navigate("/job-tracker", { state: { openNewJob: true } })}
                    >
                      Add First Job
                    </Button>
                  </Box>
                ) : (
                  <Stack spacing={1.2}>
                    {jobs.slice(0, 4).map((job) => (
                      <Stack
                        key={job._id}
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        onClick={() => navigate("/job-tracker")}
                        sx={{
                          p: 1.6,
                          borderRadius: 2.5,
                          border: 1,
                          borderColor: "divider",
                          cursor: "pointer",
                          "&:hover": { borderColor: "primary.main" },
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle2" fontWeight={700} noWrap>
                            {job.jobTitle}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap>
                            {job.company} {job.location ? `· ${job.location}` : ""}
                          </Typography>
                        </Box>
                        <Chip
                          label={job.status}
                          size="small"
                          color={STATUS_COLORS[job.status] || "default"}
                          variant="outlined"
                        />
                      </Stack>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Stack>
        </Grid>

        {/* Right: Resume Health Snapshot & Upcoming Interviews */}
        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={2.5}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography variant="h6">Resume Intelligence</Typography>
                  <Button size="small" onClick={() => navigate("/resume-analyzer")}>
                    {resume ? "Re-Analyze" : "Upload"}
                  </Button>
                </Stack>

                {loading ? (
                  <Skeleton height={130} />
                ) : resume ? (
                  <Stack direction="row" spacing={2.5} alignItems="center">
                    <ScoreRing score={resume.score || 0} size={112} strokeWidth={9} />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="subtitle2" fontWeight={700} noWrap>
                        {resume.originalName}
                      </Typography>
                      <Stack direction="row" spacing={1} sx={{ my: 1 }} flexWrap="wrap" useFlexGap>
                        <Chip
                          label={`ATS: ${resume.atsCompatibility || "Unknown"}`}
                          size="small"
                          color={
                            resume.atsCompatibility === "High"
                              ? "success"
                              : resume.atsCompatibility === "Medium"
                              ? "warning"
                              : "default"
                          }
                        />
                        {typeof resume.jdMatchScore === "number" && (
                          <Chip
                            label={`JD Match: ${resume.jdMatchScore}%`}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                        )}
                      </Stack>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        {(resume.skills || []).length} skills detected ·{" "}
                        {(resume.suggestions || []).length} improvements suggested
                      </Typography>
                    </Box>
                  </Stack>
                ) : (
                  <Box
                    sx={{
                      p: 3,
                      textAlign: "center",
                      borderRadius: 3,
                      border: 1,
                      borderStyle: "dashed",
                      borderColor: "divider",
                    }}
                  >
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      Upload your PDF or DOCX resume to unlock ATS scoring and Job Description matching.
                    </Typography>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => navigate("/resume-analyzer")}
                    >
                      Upload Resume
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography variant="h6">Upcoming Interviews</Typography>
                  <Button size="small" onClick={() => navigate("/interviews")}>
                    Schedule
                  </Button>
                </Stack>

                {metrics.upcoming.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No upcoming interviews scheduled. Keep applying!
                  </Typography>
                ) : (
                  <Stack spacing={1.4}>
                    {metrics.upcoming.slice(0, 3).map((item) => (
                      <Box
                        key={item._id}
                        sx={{
                          p: 1.8,
                          borderRadius: 2.5,
                          border: 1,
                          borderColor: "divider",
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle2" fontWeight={700}>
                            {item.company}
                          </Typography>
                          <Chip label={item.interviewType} size="small" variant="outlined" />
                        </Stack>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.8 }}>
                          {item.jobTitle} · {item.round || "Interview"}
                        </Typography>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" color="primary.main" fontWeight={600}>
                            {new Date(item.interviewDate).toLocaleString()}
                          </Typography>
                          {item.meetingLink && (
                            <Button
                              size="small"
                              href={item.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              endIcon={<OpenInNewRounded sx={{ fontSize: 14 }} />}
                              sx={{ py: 0.2, px: 1 }}
                            >
                              Join
                            </Button>
                          )}
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

export default Dashboard;
