import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { LockResetOutlined, SaveOutlined } from "@mui/icons-material";
import api from "../services/api";
import { useThemeMode } from "../context/themeMode";

function Settings() {
  const { mode, toggleMode } = useThemeMode();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    targetRole: "",
    phone: "",
    location: "",
    bio: "",
    skillsText: "",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState({ type: "", message: "" });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get("/auth/me");
        const u = res.data?.user;
        if (u) {
          setFormData({
            name: u.name || "",
            email: u.email || "",
            targetRole: u.targetRole || "",
            phone: u.phone || "",
            location: u.location || "",
            bio: u.bio || "",
            skillsText: Array.isArray(u.skills) ? u.skills.join(", ") : "",
          });
        }
      } catch {
        // Ignore if not loaded
      }
    };
    loadProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      const skills = formData.skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.put("/auth/profile", {
        name: formData.name,
        targetRole: formData.targetRole,
        phone: formData.phone,
        location: formData.location,
        bio: formData.bio,
        skills,
      });

      if (res.data?.user) {
        localStorage.setItem("userUser", JSON.stringify(res.data.user));
      }
      setFeedback({ type: "success", message: "Profile saved to MongoDB." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwFeedback({ type: "", message: "" });

    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwFeedback({ type: "error", message: "New passwords do not match." });
      return;
    }

    setPwSaving(true);
    try {
      const res = await api.put("/auth/password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwFeedback({ type: "success", message: res.data?.message || "Password updated." });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPwFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to update password.",
      });
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <Box maxWidth={900}>
      <Box sx={{ mb: 3.5 }}>
        <Typography variant="h4" sx={{ mb: 0.5 }}>
          Profile &amp; Workspace Settings
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your personal career details, security, and interface preferences.
        </Typography>
      </Box>

      {feedback.message && (
        <Alert
          severity={feedback.type || "info"}
          onClose={() => setFeedback({ type: "", message: "" })}
          sx={{ mb: 3, borderRadius: 2.5 }}
        >
          {feedback.message}
        </Alert>
      )}

      <Stack spacing={3}>
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Career Profile
            </Typography>
            <Box component="form" onSubmit={handleSave}>
              <Grid container spacing={2.2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Full Name"
                    required
                    fullWidth
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Email Address"
                    disabled
                    fullWidth
                    value={formData.email}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Target Role"
                    fullWidth
                    value={formData.targetRole}
                    onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
                    placeholder="e.g., Full-Stack MERN Developer"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Location"
                    fullWidth
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., Ahmedabad, India"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Phone Number"
                    fullWidth
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Core Skills (Comma separated)"
                    fullWidth
                    value={formData.skillsText}
                    onChange={(e) => setFormData({ ...formData, skillsText: e.target.value })}
                    placeholder="React, Node.js, MongoDB, Express"
                  />
                </Grid>
                <Grid size={12}>
                  <TextField
                    label="Short Bio"
                    multiline
                    rows={3}
                    fullWidth
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  />
                </Grid>
              </Grid>

              <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3 }}>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<SaveOutlined />}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Profile"}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Account Security (Change Password)
            </Typography>

            {pwFeedback.message && (
              <Alert
                severity={pwFeedback.type || "info"}
                onClose={() => setPwFeedback({ type: "", message: "" })}
                sx={{ mb: 2, borderRadius: 2 }}
              >
                {pwFeedback.message}
              </Alert>
            )}

            <Box component="form" onSubmit={handleChangePassword}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Current Password"
                    type="password"
                    required
                    fullWidth
                    value={pwForm.currentPassword}
                    onChange={(e) =>
                      setPwForm({ ...pwForm, currentPassword: e.target.value })
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="New Password"
                    type="password"
                    required
                    fullWidth
                    value={pwForm.newPassword}
                    onChange={(e) =>
                      setPwForm({ ...pwForm, newPassword: e.target.value })
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Confirm New Password"
                    type="password"
                    required
                    fullWidth
                    value={pwForm.confirmPassword}
                    onChange={(e) =>
                      setPwForm({ ...pwForm, confirmPassword: e.target.value })
                    }
                  />
                </Grid>
              </Grid>
              <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2.5 }}>
                <Button
                  type="submit"
                  variant="outlined"
                  startIcon={<LockResetOutlined />}
                  disabled={pwSaving}
                >
                  {pwSaving ? "Updating..." : "Update Password"}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="h6">Appearance</Typography>
                <Typography variant="body2" color="text.secondary">
                  Switch between clean Light Mode and Obsidian Dark Mode.
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip label={mode === "dark" ? "Dark Mode" : "Light Mode"} size="small" />
                <Switch checked={mode === "dark"} onChange={toggleMode} />
              </Stack>
            </Stack>
            <Divider sx={{ my: 2 }} />
            <Typography variant="caption" color="text.secondary">
              Theme preference is saved locally in your browser.
            </Typography>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}

export default Settings;
