import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  CalendarMonthOutlined,
  DeleteOutlineRounded,
  EditOutlined,
  LocationOnOutlined,
  NotificationsActiveOutlined,
  OpenInNewRounded,
  PhoneInTalkOutlined,
  VideocamOutlined,
} from "@mui/icons-material";
import api from "../services/api";

function getCountdownLabel(dateStr, status) {
  if (status !== "Scheduled") return status;
  const diffMs = new Date(dateStr) - new Date();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  if (diffHours < 0) return "Past Due";
  if (diffHours < 24) return `In ${Math.max(1, diffHours)}h`;
  const days = Math.ceil(diffHours / 24);
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

function getDefaultDateTimeLocal() {
  const dt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  dt.setMinutes(0, 0, 0);
  const offset = dt.getTimezoneOffset() * 60000;
  return new Date(dt.getTime() - offset).toISOString().slice(0, 16);
}

function Interviews() {
  const location = useLocation();
  const [interviews, setInterviews] = useState([]);
  const [tab, setTab] = useState("Upcoming");
  const [modalOpen, setModalOpen] = useState(Boolean(location.state?.company));
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [notifPerm, setNotifPerm] = useState(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  const [formData, setFormData] = useState({
    company: location.state?.company || "",
    jobTitle: location.state?.jobTitle || "",
    round: "Technical Round",
    interviewDate: getDefaultDateTimeLocal(),
    interviewType: "Online",
    meetingLink: "",
    location: "",
    status: "Scheduled",
    notes: "",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get("/interviews");
        if (!active) return;
        setInterviews(Array.isArray(res.data) ? res.data : res.data?.interviews || []);
      } catch {
        if (active) setFeedback({ type: "error", message: "Failed to load interviews." });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const now = new Date();
    return interviews.filter((item) => {
      if (tab === "All") return true;
      if (tab === "Upcoming") {
        return item.status === "Scheduled" && new Date(item.interviewDate) >= now;
      }
      return item.status === tab;
    });
  }, [interviews, tab]);

  const openCreate = () => {
    setEditing(null);
    setFormData({
      company: "",
      jobTitle: "",
      round: "Technical Round",
      interviewDate: getDefaultDateTimeLocal(),
      interviewType: "Online",
      meetingLink: "",
      location: "",
      status: "Scheduled",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    const dt = new Date(item.interviewDate);
    const offset = dt.getTimezoneOffset() * 60000;
    const localVal = new Date(dt.getTime() - offset).toISOString().slice(0, 16);

    setFormData({
      company: item.company || "",
      jobTitle: item.jobTitle || "",
      round: item.round || "Technical Round",
      interviewDate: localVal,
      interviewType: item.interviewType || "Online",
      meetingLink: item.meetingLink || "",
      location: item.location || "",
      status: item.status || "Scheduled",
      notes: item.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      if (editing) {
        const res = await api.put(`/interviews/${editing._id}`, formData);
        setInterviews((prev) =>
          prev.map((i) => (i._id === editing._id ? res.data.interview : i))
        );
        setFeedback({ type: "success", message: "Interview updated." });
      } else {
        const res = await api.post("/interviews", formData);
        setInterviews((prev) =>
          [...prev, res.data.interview].sort(
            (a, b) => new Date(a.interviewDate) - new Date(b.interviewDate)
          )
        );
        setFeedback({
          type: "success",
          message: res.data?.message || "Interview scheduled!",
        });
      }
      setModalOpen(false);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to save interview.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/interviews/${id}`);
      setInterviews((prev) => prev.filter((i) => i._id !== id));
      setFeedback({ type: "success", message: "Interview removed." });
    } catch {
      setFeedback({ type: "error", message: "Could not delete interview." });
    }
  };

  const handleEnableBrowserAlerts = async () => {
    if (typeof Notification === "undefined") return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === "granted") {
      new Notification("CareerPilot AI Alerts Enabled", {
        body: "You'll receive browser reminders when interviews are coming up soon.",
      });
    }
  };

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            Interview Hub
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage upcoming rounds, email calendar invites, and technical prep notes.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.2} alignItems="center">
          {notifPerm === "default" && (
            <Button
              variant="outlined"
              startIcon={<NotificationsActiveOutlined />}
              onClick={handleEnableBrowserAlerts}
            >
              Enable Alerts
            </Button>
          )}
          {notifPerm === "granted" && (
            <Chip
              icon={<NotificationsActiveOutlined sx={{ fontSize: 16 }} />}
              label="Browser Alerts On"
              color="success"
              variant="outlined"
            />
          )}
          <Button variant="contained" startIcon={<AddRounded />} onClick={openCreate}>
            Schedule Interview
          </Button>
        </Stack>
      </Stack>

      {feedback.message && (
        <Alert
          severity={feedback.type || "info"}
          onClose={() => setFeedback({ type: "", message: "" })}
          sx={{ mb: 2.5, borderRadius: 2.5 }}
        >
          {feedback.message}
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab value="Upcoming" label="Upcoming" />
        <Tab value="All" label={`All (${interviews.length})`} />
        <Tab value="Completed" label="Completed" />
        <Tab value="Cancelled" label="Cancelled" />
      </Tabs>

      {filtered.length === 0 ? (
        <Card>
          <CardContent sx={{ p: 5, textAlign: "center" }}>
            <CalendarMonthOutlined sx={{ fontSize: 42, color: "text.secondary", mb: 1 }} />
            <Typography variant="h6" sx={{ mb: 0.8 }}>
              No {tab.toLowerCase()} interviews
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Keep your interview schedule and prep notes organized here.
            </Typography>
            <Button variant="outlined" startIcon={<AddRounded />} onClick={openCreate}>
              Schedule Interview
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2.5}>
          {filtered.map((item) => {
            const countdown = getCountdownLabel(item.interviewDate, item.status);
            const TypeIcon =
              item.interviewType === "Online"
                ? VideocamOutlined
                : item.interviewType === "Phone"
                ? PhoneInTalkOutlined
                : LocationOnOutlined;

            return (
              <Grid key={item._id} size={{ xs: 12, md: 6 }}>
                <Card sx={{ height: "100%" }}>
                  <CardContent sx={{ p: 3, display: "flex", flexDirection: "column", height: "100%" }}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      sx={{ mb: 1.5 }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip
                          label={countdown}
                          size="small"
                          color={
                            item.status === "Completed"
                              ? "success"
                              : item.status === "Cancelled"
                              ? "error"
                              : "primary"
                          }
                        />
                        <Chip
                          icon={<TypeIcon sx={{ fontSize: 15 }} />}
                          label={item.interviewType}
                          size="small"
                          variant="outlined"
                        />
                      </Stack>

                      <Stack direction="row" spacing={0.5}>
                        <IconButton size="small" onClick={() => openEdit(item)}>
                          <EditOutlined fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(item._id)}
                        >
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>

                    <Typography variant="h6" sx={{ fontSize: "1.08rem" }}>
                      {item.jobTitle}
                    </Typography>
                    <Typography variant="subtitle2" color="primary.main" fontWeight={700} sx={{ mb: 1 }}>
                      {item.company} · {item.round || "Interview Round"}
                    </Typography>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      {new Date(item.interviewDate).toLocaleString()}
                    </Typography>

                    {item.notes && (
                      <Box
                        sx={{
                          p: 1.5,
                          mb: 2,
                          borderRadius: 2,
                          border: 1,
                          borderColor: "divider",
                          flex: 1,
                        }}
                      >
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          PREP NOTES
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.4, whiteSpace: "pre-wrap" }}>
                          {item.notes}
                        </Typography>
                      </Box>
                    )}

                    <Stack direction="row" spacing={1} sx={{ mt: "auto" }}>
                      {item.meetingLink && (
                        <Button
                          variant="contained"
                          size="small"
                          href={item.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          endIcon={<OpenInNewRounded />}
                        >
                          Join Meeting
                        </Button>
                      )}
                      {item.location && (
                        <Chip
                          icon={<LocationOnOutlined />}
                          label={item.location}
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? "Edit Interview" : "Schedule Interview"}</DialogTitle>
        <Box component="form" onSubmit={handleSave}>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Company"
                    required
                    fullWidth
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Job Title"
                    required
                    fullWidth
                    value={formData.jobTitle}
                    onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Round"
                    fullWidth
                    value={formData.round}
                    onChange={(e) => setFormData({ ...formData, round: e.target.value })}
                    placeholder="e.g., Technical Round 1"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Date & Time"
                    type="datetime-local"
                    required
                    fullWidth
                    slotProps={{ inputLabel: { shrink: true } }}
                    value={formData.interviewDate}
                    onChange={(e) => setFormData({ ...formData, interviewDate: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    select
                    label="Format"
                    fullWidth
                    value={formData.interviewType}
                    onChange={(e) => setFormData({ ...formData, interviewType: e.target.value })}
                  >
                    {["Online", "Phone", "In-person"].map((t) => (
                      <MenuItem key={t} value={t}>
                        {t}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    select
                    label="Status"
                    fullWidth
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    {["Scheduled", "Completed", "Cancelled"].map((s) => (
                      <MenuItem key={s} value={s}>
                        {s}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>

              {formData.interviewType === "Online" && (
                <TextField
                  label="Meeting Link"
                  fullWidth
                  value={formData.meetingLink}
                  onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                  placeholder="https://meet.google.com/..."
                />
              )}

              {formData.interviewType === "In-person" && (
                <TextField
                  label="Office Location"
                  fullWidth
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              )}

              <TextField
                label="Preparation Notes"
                multiline
                rows={3}
                fullWidth
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Topics to revise, interviewer names, questions to ask..."
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Changes" : "Schedule"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

export default Interviews;
