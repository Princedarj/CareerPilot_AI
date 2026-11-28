import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import {
  ArrowBackRounded,
  ArrowForwardRounded,
  BadgeOutlined,
  CheckCircleRounded,
  EmailOutlined,
  LockOutlined,
  PersonOutlineRounded,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import api from "../services/api";
import BrandLogo from "../components/BrandLogo";

function getPasswordStrength(password) {
  let score = 0;
  if (password.length >= 6) score += 25;
  if (password.length >= 10) score += 25;
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 25;
  if (/[^A-Za-z0-9]/.test(password)) score += 25;
  return score;
}

function Register() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    targetRole: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(formData.password);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/register", formData);
      const { token, user } = response.data;

      if (token && user) {
        localStorage.setItem("userToken", token);
        localStorage.setItem("userUser", JSON.stringify(user));
        navigate("/dashboard", { replace: true });
      } else {
        navigate("/user-login", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please check your details."
      );
    } finally {
      setLoading(false);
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
        }}
      >
        <BrandLogo size={38} onClick={() => navigate("/")} />

        <Box sx={{ maxWidth: 460 }}>
          <Typography variant="h2" sx={{ fontSize: "2.35rem", lineHeight: 1.15, mb: 2 }}>
            Build a sharper resume &amp; track every opportunity.
          </Typography>
          <Typography sx={{ color: "rgba(226,232,240,0.78)", lineHeight: 1.7, mb: 4 }}>
            Your personalized workspace syncs resume intelligence, job applications,
            interview schedules, and career analytics in one secure MongoDB account.
          </Typography>

          <Stack spacing={1.5}>
            {[
              "Upload PDF or DOCX resumes for immediate ATS scoring",
              "Compare your resume against any Job Description",
              "Manage interviews and career progress in real time",
            ].map((item) => (
              <Stack key={item} direction="row" spacing={1.2} alignItems="center">
                <CheckCircleRounded sx={{ fontSize: 18, color: "#34D399" }} />
                <Typography variant="body2" sx={{ color: "rgba(241,245,249,0.9)" }}>
                  {item}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Box>

        <Typography variant="caption" sx={{ color: "rgba(148,163,184,0.7)" }}>
          Free for students, graduates, and job seekers
        </Typography>
      </Box>

      {/* Right Form */}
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
            maxWidth: 450,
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
            Create your account
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Start optimizing your resume and job search in under a minute.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2.5 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                label="Full Name"
                name="name"
                required
                fullWidth
                value={formData.name}
                onChange={handleChange}
                placeholder="Prince Darji"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <PersonOutlineRounded fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                  },
                }}
              />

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

              <TextField
                label="Target Role (Optional)"
                name="targetRole"
                fullWidth
                value={formData.targetRole}
                onChange={handleChange}
                placeholder="e.g., MERN Stack Developer"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <BadgeOutlined fontSize="small" color="action" />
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
                  placeholder="Minimum 6 characters"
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
                {formData.password && (
                  <Box sx={{ mt: 1 }}>
                    <LinearProgress
                      variant="determinate"
                      value={strength}
                      color={
                        strength >= 75 ? "success" : strength >= 50 ? "warning" : "error"
                      }
                      sx={{ height: 5, borderRadius: 999 }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      Password strength:{" "}
                      {strength >= 75 ? "Strong" : strength >= 50 ? "Fair" : "Weak"}
                    </Typography>
                  </Box>
                )}
              </Box>

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                endIcon={loading ? <CircularProgress size={18} color="inherit" /> : <ArrowForwardRounded />}
                sx={{ py: 1.35, mt: 0.5 }}
              >
                {loading ? "Creating Account..." : "Create Free Account"}
              </Button>
            </Stack>
          </Box>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: "center" }}>
            Already have an account?{" "}
            <Link
              to="/user-login"
              style={{
                color: theme.palette.primary.main,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Sign in
            </Link>
          </Typography>
        </Paper>
      </Box>
    </Box>
  );
}

export default Register;
