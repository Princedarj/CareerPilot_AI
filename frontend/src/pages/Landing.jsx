import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  IconButton,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import {
  AnalyticsOutlined,
  ArrowForwardRounded,
  AutoAwesomeRounded,
  CheckCircleRounded,
  DarkModeOutlined,
  DescriptionOutlined,
  LightModeOutlined,
  RecordVoiceOverOutlined,
  ShieldOutlined,
  TrackChangesRounded,
  ViewKanbanOutlined,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import ScoreRing from "../components/ScoreRing";
import { useThemeMode } from "../context/themeMode";
import { getValidAdminSession, getValidUserSession } from "../utils/authSession";

function Landing() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { mode, toggleMode } = useThemeMode();
  const isDark = theme.palette.mode === "dark";

  const hasUserSession = Boolean(getValidUserSession());
  const hasAdminSession = Boolean(getValidAdminSession());

  const features = [
    {
      icon: <DescriptionOutlined />,
      title: "AI Resume & ATS Studio",
      description:
        "Upload PDF or DOCX resumes, get instant ATS compatibility scores, section audits, and concrete rewrite recommendations.",
      tag: "PDF & DOCX Parsing",
    },
    {
      icon: <TrackChangesRounded />,
      title: "Resume-vs-JD Matcher",
      description:
        "Paste any target Job Description to uncover exact match percentages, matched competencies, and missing keywords before applying.",
      tag: "Keyword Gap Engine",
    },
    {
      icon: <ViewKanbanOutlined />,
      title: "Kanban & Table Job CRM",
      description:
        "Track every opportunity across Saved, Applied, Interview, Offer, and Rejected stages with drag-and-drop pipeline control.",
      tag: "Full Pipeline CRM",
    },
    {
      icon: <RecordVoiceOverOutlined />,
      title: "Interview Command Hub",
      description:
        "Schedule Online, Phone, or In-person rounds with live countdown reminders, one-click meeting links, and prep notes.",
      tag: "Smart Reminders",
    },
    {
      icon: <AutoAwesomeRounded />,
      title: "Context-Aware AI Copilot",
      description:
        "Chat with an AI career coach that actually knows your resume score, target stack, tracked jobs, and upcoming interviews.",
      tag: "Live Workspace Context",
    },
    {
      icon: <AnalyticsOutlined />,
      title: "Conversion & Funnel Analytics",
      description:
        "Visualize your application-to-interview conversion rate, skill readiness, and weekly job-search momentum.",
      tag: "Real-Time Insights",
    },
  ];

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "background.default",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Subtle Ambient Background Gradient */}
      <Box
        sx={{
          position: "absolute",
          top: -180,
          left: "50%",
          transform: "translateX(-50%)",
          width: 1100,
          height: 560,
          borderRadius: "50%",
          background: isDark
            ? "radial-gradient(circle, rgba(99,102,241,0.18) 0%, rgba(6,182,212,0.06) 45%, transparent 72%)"
            : "radial-gradient(circle, rgba(79,70,229,0.12) 0%, rgba(6,182,212,0.07) 45%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Sticky Top Navbar */}
      <Box
        component="header"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          backdropFilter: "blur(14px)",
          backgroundColor: isDark
            ? "rgba(9, 13, 22, 0.78)"
            : "rgba(248, 250, 252, 0.82)",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              height: 72,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <BrandLogo size={36} onClick={() => navigate("/")} />

            <Box
              sx={{
                display: { xs: "none", md: "flex" },
                alignItems: "center",
                gap: 2.5,
              }}
            >
              <Button color="inherit" href="#features">
                Features
              </Button>
              <Button color="inherit" href="#workflow">
                How It Works
              </Button>
              <Button color="inherit" onClick={() => navigate("/login")}>
                Admin Console
              </Button>
            </Box>

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.2,
              }}
            >
              <IconButton
                onClick={toggleMode}
                aria-label="Toggle theme"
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

              {hasUserSession ? (
                <Button
                  variant="contained"
                  endIcon={<ArrowForwardRounded />}
                  onClick={() => navigate("/dashboard")}
                >
                  Open Workspace
                </Button>
              ) : hasAdminSession ? (
                <Button
                  variant="contained"
                  endIcon={<ArrowForwardRounded />}
                  onClick={() => navigate("/admin")}
                >
                  Admin Console
                </Button>
              ) : (
                <>
                  <Button
                    variant="text"
                    color="inherit"
                    onClick={() => navigate("/user-login")}
                    sx={{ display: { xs: "none", sm: "inline-flex" } }}
                  >
                    Sign In
                  </Button>
                  <Button
                    variant="contained"
                    endIcon={<ArrowForwardRounded />}
                    onClick={() => navigate("/register")}
                  >
                    Get Started
                  </Button>
                </>
              )}
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Hero Section */}
      <Container maxWidth="lg" sx={{ pt: { xs: 7, md: 10 }, pb: 8, position: "relative" }}>
        <Grid container spacing={5} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Chip
              icon={<AutoAwesomeRounded sx={{ fontSize: 16 }} />}
              label="MERN Career Intelligence Platform"
              size="small"
              sx={{
                mb: 2.5,
                px: 1,
                py: 2,
                bgcolor: isDark
                  ? "rgba(99, 102, 241, 0.16)"
                  : "rgba(79, 70, 229, 0.09)",
                color: "primary.main",
                border: 1,
                borderColor: isDark
                  ? "rgba(99, 102, 241, 0.35)"
                  : "rgba(79, 70, 229, 0.2)",
              }}
            />

            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: "2.35rem", sm: "3rem", md: "3.4rem" },
                lineHeight: 1.08,
                mb: 2.5,
              }}
            >
              Land more interviews with{" "}
              <Box
                component="span"
                sx={{
                  background: "linear-gradient(135deg, #4F46E5 0%, #06B6D4 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                AI-guided precision.
              </Box>
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ fontSize: "1.08rem", lineHeight: 1.7, mb: 4, maxWidth: 520 }}
            >
              Stop juggling spreadsheets and guesswork. CareerPilot AI audits your resume
              against real ATS criteria, matches you to job descriptions, and organizes your
              entire application & interview pipeline in one workspace.
            </Typography>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 4 }}>
              <Button
                variant="contained"
                size="large"
                endIcon={<ArrowForwardRounded />}
                onClick={() => navigate(hasUserSession ? "/dashboard" : "/register")}
                sx={{ py: 1.4, px: 3 }}
              >
                {hasUserSession ? "Go to Dashboard" : "Create Free Account"}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate("/user-login")}
                sx={{ py: 1.4, px: 3 }}
              >
                Sign In to Workspace
              </Button>
            </Stack>

            <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
              {["Instant PDF/DOCX ATS Audit", "Job Description Matcher", "Kanban Pipeline CRM"].map(
                (item) => (
                  <Stack key={item} direction="row" spacing={0.8} alignItems="center">
                    <CheckCircleRounded sx={{ fontSize: 17, color: "success.main" }} />
                    <Typography variant="body2" color="text.secondary" fontWeight={500}>
                      {item}
                    </Typography>
                  </Stack>
                )
              )}
            </Stack>
          </Grid>

          {/* Interactive SaaS Preview Card */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card
              sx={{
                p: 2.5,
                borderRadius: 4,
                boxShadow: isDark
                  ? "0 25px 60px -15px rgba(0,0,0,0.65)"
                  : "0 25px 60px -15px rgba(15,23,42,0.12)",
              }}
            >
              {/* Mock Window Header */}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1.5,
                  pb: 2,
                  mb: 2.5,
                  borderBottom: 1,
                  borderColor: "divider",
                }}
              >
                <Box sx={{ display: "flex", gap: 0.8, flexShrink: 0 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#EF4444" }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#F59E0B" }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#10B981" }} />
                </Box>
                <Typography variant="caption" color="text.secondary" fontWeight={600} noWrap>
                  workspace.careerpilot.ai
                </Typography>
                <Chip label="Live Sync" size="small" color="success" variant="outlined" />
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 3,
                      border: 1,
                      borderColor: "divider",
                      textAlign: "center",
                      bgcolor: isDark ? "rgba(255,255,255,0.02)" : "#F8FAFC",
                    }}
                  >
                    <ScoreRing score={88} size={112} strokeWidth={9} label="ATS Score" />
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 1.5 }}>
                      High ATS Readiness
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      14 skills matched • JD Match 84%
                    </Typography>
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 7 }}>
                  <Stack spacing={1.5}>
                    <Box
                      sx={{
                        p: 1.8,
                        borderRadius: 3,
                        border: 1,
                        borderColor: "divider",
                      }}
                    >
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>
                        ACTIVE PIPELINE
                      </Typography>
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                        <Chip label="Applied · 12" size="small" color="primary" variant="outlined" />
                        <Chip label="Interview · 4" size="small" color="warning" variant="outlined" />
                        <Chip label="Offer · 2" size="small" color="success" />
                      </Stack>
                    </Box>

                    <Box
                      sx={{
                        p: 1.8,
                        borderRadius: 3,
                        border: 1,
                        borderColor: "divider",
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          UPCOMING INTERVIEW
                        </Typography>
                        <Chip label="Tomorrow · 10:30 AM" size="small" color="secondary" />
                      </Stack>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 0.8 }}>
                        Full-Stack Engineer — Linear Labs
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Technical System Design · Google Meet
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
              </Grid>
            </Card>
          </Grid>
        </Grid>
      </Container>

      {/* Feature Grid */}
      <Container id="features" maxWidth="lg" sx={{ py: 8 }}>
        <Box sx={{ textAlign: "center", mb: 6, maxWidth: 640, mx: "auto" }}>
          <Typography variant="overline" color="primary.main" fontWeight={700}>
            PLATFORM CAPABILITIES
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: "1.9rem", md: "2.4rem" }, mt: 1, mb: 1.5 }}>
            Everything you need to run a structured job search
          </Typography>
          <Typography color="text.secondary">
            Built on a unified MongoDB data layer so your resume insights, target jobs,
            interviews, and AI coaching stay synchronized automatically.
          </Typography>
        </Box>

        <Grid container spacing={2.5}>
          {features.map((feat) => (
            <Grid key={feat.title} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card
                sx={{
                  height: "100%",
                  transition: "transform 0.2s ease, border-color 0.2s ease",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    borderColor: "primary.main",
                  },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 2 }}
                  >
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2.5,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: isDark
                          ? "rgba(99,102,241,0.16)"
                          : "rgba(79,70,229,0.09)",
                        color: "primary.main",
                      }}
                    >
                      {feat.icon}
                    </Box>
                    <Chip label={feat.tag} size="small" variant="outlined" />
                  </Stack>

                  <Typography variant="h6" sx={{ mb: 1, fontSize: "1.05rem" }}>
                    {feat.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                    {feat.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Workflow Section */}
      <Container id="workflow" maxWidth="lg" sx={{ py: 7 }}>
        <Card sx={{ p: { xs: 3, md: 5 }, borderRadius: 4 }}>
          <Grid container spacing={4} alignItems="center">
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography variant="overline" color="secondary.main" fontWeight={700}>
                3-STEP WORKFLOW
              </Typography>
              <Typography variant="h3" sx={{ mt: 1, mb: 1.5 }}>
                From upload to offer letter.
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                Designed for students, graduates, and working professionals who want
                clarity and measurable progress every week.
              </Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 8 }}>
              <Grid container spacing={2.5}>
                {[
                  {
                    step: "01",
                    title: "Upload & Audit Resume",
                    desc: "Drop your PDF/DOCX resume to extract text, detect skills, and benchmark ATS quality.",
                  },
                  {
                    step: "02",
                    title: "Match & Track Jobs",
                    desc: "Compare against target job descriptions and move opportunities across Kanban stages.",
                  },
                  {
                    step: "03",
                    title: "Ace Interviews with AI",
                    desc: "Track interview schedules, prep with context-aware AI coaching, and monitor analytics.",
                  },
                ].map((item) => (
                  <Grid key={item.step} size={{ xs: 12, sm: 4 }}>
                    <Box
                      sx={{
                        p: 2.5,
                        height: "100%",
                        borderRadius: 3,
                        border: 1,
                        borderColor: "divider",
                        bgcolor: isDark ? "rgba(255,255,255,0.02)" : "#F8FAFC",
                      }}
                    >
                      <Typography
                        className="mono-num"
                        sx={{ fontWeight: 700, color: "primary.main", mb: 1 }}
                      >
                        {item.step}
                      </Typography>
                      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.8 }}>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                        {item.desc}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Card>
      </Container>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          borderTop: 1,
          borderColor: "divider",
          py: 4,
          mt: 4,
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <BrandLogo size={30} />
            <Stack direction="row" spacing={1} alignItems="center">
              <ShieldOutlined sx={{ fontSize: 16, color: "text.secondary" }} />
              <Typography variant="caption" color="text.secondary">
                CareerPilot AI · MERN Stack (MongoDB, Express, React, Node.js)
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button size="small" onClick={() => navigate("/user-login")}>
                User Login
              </Button>
              <Button size="small" onClick={() => navigate("/login")}>
                Admin Portal
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}

export default Landing;
