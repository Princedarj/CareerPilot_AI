import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import {
  AdminPanelSettingsOutlined,
  ArrowBackRounded,
  ArrowForwardRounded,
  CheckCircleRounded,
  EmailOutlined,
  LockOutlined,
  PersonOutlineRounded,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import api from "../services/api";
import BrandLogo from "../components/BrandLogo";

function Login({ userOnly = false }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [portalMode, setPortalMode] = useState(userOnly ? "user" : "admin");
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Forgot password modal state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetFeedback, setResetFeedback] = useState({ type: "", message: "" });
  const [resetLoading, setResetLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", formData);
      const { token, user } = response.data;
      const role = user?.role;

      if (!token || !user) {
        setError("Invalid response received from server.");
        return;
      }

      if (portalMode === "user") {
        if (role !== "user") {
          setError("This is an administrator account. Switch to the Admin tab to sign in.");
          return;
        }
        localStorage.setItem("userToken", token);
        localStorage.setItem("userUser", JSON.stringify(user));
        navigate("/dashboard", { replace: true });
      } else {
        if (role !== "admin") {
          setError("Administrator access required. Switch to the Job Seeker tab to sign in.");
          return;
        }
        localStorage.setItem("adminToken", token);
        localStorage.setItem("adminUser", JSON.stringify(user));
        navigate("/admin", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Sign in failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetFeedback({ type: "", message: "" });
    try {
      const res = await api.post("/auth/forgot-password", { email: resetEmail });
      const devCode = res.data?.devResetCode;
      setResetFeedback({
        type: "success",
        message: devCode
          ? `${res.data.message} Dev code: ${devCode}`
          : res.data?.message || "Reset code sent.",
      });
      if (devCode) setResetCode(devCode);
      setResetStep(2);
    } catch (err) {
      setResetFeedback({
        type: "error",
        message: err.response?.data?.message || "Could not request reset code.",
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetFeedback({ type: "", message: "" });
    try {
      const res = await api.post("/auth/reset-password", {
        email: resetEmail,
        code: resetCode,
        newPassword: resetNewPassword,
      });
      setResetFeedback({ type: "success", message: res.data?.message || "Password reset!" });
      setTimeout(() => {
        setResetOpen(false);
        setResetStep(1);
        setResetCode("");
        setResetNewPassword("");
      }, 1200);
    } catch (err) {
      setResetFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to reset password.",
      });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "1.05fr 1fr" },
        bgcolor: "background.default",
      }}
    >
      {/* Left Brand Showcase */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          justifyContent: "space-between",
          p: 6,
          background:
            "linear-gradient(155deg, #0F172A 0%, #1E1B4B 55%, #0F172A 100%)",
          color: "#F8FAFC",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: -100,
            right: -100,
            width: 380,
            height: 380,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(99,102,241,0.35), transparent 70%)",
          }}
        />

        <Box sx={{ position: "relative" }}>
          <BrandLogo size={38} onClick={() => navigate("/")} />
        </Box>

        <Box sx={{ position: "relative", maxWidth: 460 }}>
          <Chip
            label="AI-Powered Career Operating System"
            size="small"
            sx={{
              mb: 2.5,
              bgcolor: "rgba(99,102,241,0.2)",
              color: "#C7D2FE",
              border: "1px solid rgba(129,140,248,0.3)",
            }}
          />
          <Typography variant="h2" sx={{ fontSize: "2.4rem", lineHeight: 1.15, mb: 2 }}>
            Turn every application into a measurable advantage.
          </Typography>
          <Typography sx={{ color: "rgba(226,232,240,0.78)", lineHeight: 1.7, mb: 4 }}>
            Audit your resume with ATS intelligence, track job pipelines on an interactive
            Kanban board, and stay ahead of every interview round.
          </Typography>

          <Stack spacing={1.5}>
            {[
              "Cloud-backed resume versions & Job Description keyword matching",
              "Real-time MongoDB persistence across resumes, jobs & interviews",
              "Context-aware AI Assistant tailored to your career data",
            ].map((point) => (
              <Stack key={point} direction="row" spacing={1.2} alignItems="center">
                <CheckCircleRounded sx={{ fontSize: 18, color: "#34D399" }} />
                <Typography variant="body2" sx={{ color: "rgba(241,245,249,0.9)" }}>
                  {point}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Box>

        <Typography variant="caption" sx={{ color: "rgba(148,163,184,0.7)" }}>
          CareerPilot AI · Production MERN Workspace
        </Typography>
      </Box>

      {/* Right Sign-In Form */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 2.5, sm: 5 },
        }}
      >
        <Paper
          sx={{
            width: "100%",
            maxWidth: 440,
            p: { xs: 3, sm: 4 },
            borderRadius: 4,
            border: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            boxShadow: isDark
              ? "0 20px 50px rgba(0,0,0,0.45)"
              : "0 20px 50px rgba(15,23,42,0.06)",
          }}
        >
          <Button
            startIcon={<ArrowBackRounded />}
            size="small"
            color="inherit"
            onClick={() => navigate("/")}
            sx={{ mb: 2, px: 0, color: "text.secondary" }}
          >
            Back to Home
          </Button>

          <Typography variant="h4" sx={{ mb: 0.8 }}>
            Welcome back
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            Sign in to continue to your CareerPilot AI workspace.
          </Typography>

          <Tabs
            value={portalMode}
            onChange={(_, val) => {
              setPortalMode(val);
              setError("");
            }}
            variant="fullWidth"
            sx={{
              mb: 3,
              p: 0.5,
              borderRadius: 2.5,
              bgcolor: isDark ? "rgba(255,255,255,0.04)" : "#F1F5F9",
              minHeight: 42,
              "& .MuiTabs-indicator": { display: "none" },
              "& .MuiTab-root": {
                minHeight: 36,
                borderRadius: 2,
                fontWeight: 600,
                fontSize: "0.85rem",
              },
              "& .Mui-selected": {
                bgcolor: "background.paper",
                color: "text.primary",
                boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
              },
            }}
          >
            <Tab
              value="user"
              icon={<PersonOutlineRounded fontSize="small" />}
              iconPosition="start"
              label="Job Seeker"
            />
            <Tab
              value="admin"
              icon={<AdminPanelSettingsOutlined fontSize="small" />}
              iconPosition="start"
              label="Admin"
            />
          </Tabs>

          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2.5 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2.2}>
              <TextField
                label="Email Address"
                name="email"
                type="email"
                required
                fullWidth
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailOutlined fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <Box>
                <TextField
                  label="Password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  fullWidth
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlined fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword((prev) => !prev)}
                            edge="end"
                            aria-label="Toggle password visibility"
                          >
                            {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Stack direction="row" justifyContent="flex-end" sx={{ mt: 0.6 }}>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => {
                      setResetEmail(formData.email || "");
                      setResetFeedback({ type: "", message: "" });
                      setResetStep(1);
                      setResetOpen(true);
                    }}
                    sx={{ p: 0, fontSize: "0.78rem" }}
                  >
                    Forgot password?
                  </Button>
                </Stack>
              </Box>

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                endIcon={loading ? <CircularProgress size={18} color="inherit" /> : <ArrowForwardRounded />}
                sx={{ py: 1.35 }}
              >
                {loading
                  ? "Signing in..."
                  : portalMode === "admin"
                  ? "Sign In to Admin Console"
                  : "Sign In to Workspace"}
              </Button>
            </Stack>
          </Box>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: "center" }}>
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              style={{
                color: theme.palette.primary.main,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Create free account
            </Link>
          </Typography>
        </Paper>
      </Box>

      {/* Forgot / Reset Password Modal */}
      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Reset Password</DialogTitle>
        <Box component="form" onSubmit={resetStep === 1 ? handleRequestReset : handleConfirmReset}>
          <DialogContent dividers>
            <Stack spacing={2}>
              {resetFeedback.message && (
                <Alert severity={resetFeedback.type || "info"} sx={{ borderRadius: 2 }}>
                  {resetFeedback.message}
                </Alert>
              )}

              <TextField
                label="Account Email"
                type="email"
                required
                fullWidth
                disabled={resetStep === 2}
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />

              {resetStep === 2 && (
                <>
                  <TextField
                    label="6-Character Reset Code"
                    required
                    fullWidth
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                  />
                  <TextField
                    label="New Password (min 6 chars)"
                    type="password"
                    required
                    fullWidth
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                  />
                </>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setResetOpen(false)}>Cancel</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={resetLoading}
              >
                {resetLoading
                  ? "Sending..."
                  : resetStep === 1
                  ? "Send Reset Code"
                  : "Reset Password"}
              </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

export default Login;
