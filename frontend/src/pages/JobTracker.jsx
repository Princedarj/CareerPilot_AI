import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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
  Divider,
  Drawer,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useTheme,
} from "@mui/material";
import {
  AddRounded,
  CloseRounded,
  DeleteOutlineRounded,
  EditOutlined,
  OpenInNewRounded,
  RecordVoiceOverOutlined,
  SearchRounded,
  TableRowsOutlined,
  TrackChangesRounded,
  ViewKanbanOutlined,
} from "@mui/icons-material";
import api from "../services/api";

const STAGES = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

const STAGE_META = {
  Saved: { color: "default", accent: "#64748B" },
  Applied: { color: "primary", accent: "#4F46E5" },
  Interview: { color: "warning", accent: "#F59E0B" },
  Offer: { color: "success", accent: "#10B981" },
  Rejected: { color: "error", accent: "#EF4444" },
};

const EMPTY_FORM = {
  company: "",
  jobTitle: "",
  location: "",
  jobType: "Full-time",
  priority: "Medium",
  salary: "",
  jobUrl: "",
  applicationDate: new Date().toISOString().slice(0, 10),
  status: "Applied",
  jobDescription: "",
  notes: "",
};

function JobTracker() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const navigate = useNavigate();
  const location = useLocation();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("kanban");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [draggingId, setDraggingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(Boolean(location.state?.openNewJob));
  const [editingJob, setEditingJob] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [drawerJob, setDrawerJob] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const loadJobs = useCallback(async () => {
    try {
      const res = await api.get("/jobs");
      const list = Array.isArray(res.data) ? res.data : res.data?.jobs || [];
      setJobs(list);
    } catch {
      setFeedback({ type: "error", message: "Failed to load job applications." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get("/jobs");
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.jobs || [];
        setJobs(list);
      } catch {
        if (active) setFeedback({ type: "error", message: "Failed to load job applications." });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesStatus = statusFilter === "All" || job.status === statusFilter;
      const matchesQuery =
        !q ||
        job.company?.toLowerCase().includes(q) ||
        job.jobTitle?.toLowerCase().includes(q) ||
        job.location?.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [jobs, search, statusFilter]);

  const openCreateModal = (defaultStatus = "Applied") => {
    setEditingJob(null);
    setFormData({ ...EMPTY_FORM, status: defaultStatus });
    setModalOpen(true);
  };

  const openEditModal = (job) => {
    setEditingJob(job);
    setFormData({
      company: job.company || "",
      jobTitle: job.jobTitle || "",
      location: job.location || "",
      jobType: job.jobType || "Full-time",
      priority: job.priority || "Medium",
      salary: job.salary || "",
      jobUrl: job.jobUrl || "",
      applicationDate: job.applicationDate ? job.applicationDate.slice(0, 10) : "",
      status: job.status || "Saved",
      jobDescription: job.jobDescription || "",
      notes: job.notes || "",
    });
    setModalOpen(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      if (editingJob) {
        const res = await api.put(`/jobs/${editingJob._id}`, formData);
        const updated = res.data?.job;
        setJobs((prev) => prev.map((j) => (j._id === editingJob._id ? updated : j)));
        if (drawerJob?._id === editingJob._id) setDrawerJob(updated);
        setFeedback({ type: "success", message: "Application updated." });
      } else {
        const res = await api.post("/jobs", formData);
        setJobs((prev) => [res.data.job, ...prev]);
        setFeedback({ type: "success", message: "Application added to pipeline." });
      }
      setModalOpen(false);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to save application.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (jobId, newStatus) => {
    setJobs((prev) =>
      prev.map((j) => (j._id === jobId ? { ...j, status: newStatus } : j))
    );
    if (drawerJob?._id === jobId) {
      setDrawerJob((prev) => (prev ? { ...prev, status: newStatus } : null));
    }

    try {
      await api.put(`/jobs/${jobId}`, { status: newStatus });
    } catch {
      loadJobs();
      setFeedback({ type: "error", message: "Could not update job status." });
    }
  };

  const handleDeleteJob = async (jobId) => {
    try {
      await api.delete(`/jobs/${jobId}`);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
      if (drawerJob?._id === jobId) setDrawerJob(null);
      setFeedback({ type: "success", message: "Application removed." });
    } catch {
      setFeedback({ type: "error", message: "Failed to delete application." });
    }
  };

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            Job Pipeline CRM
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Drag cards across stages or switch to table view to manage your applications.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.2}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={viewMode}
            onChange={(_, v) => v && setViewMode(v)}
          >
            <ToggleButton value="kanban">
              <ViewKanbanOutlined fontSize="small" sx={{ mr: 0.7 }} /> Board
            </ToggleButton>
            <ToggleButton value="table">
              <TableRowsOutlined fontSize="small" sx={{ mr: 0.7 }} /> Table
            </ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={() => openCreateModal("Applied")}
          >
            Add Application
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

      {/* Search & Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2 }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
          >
            <TextField
              size="small"
              placeholder="Search company, role, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: { md: 320 } }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRounded fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap>
              {["All", ...STAGES].map((stage) => (
                <Chip
                  key={stage}
                  label={
                    stage === "All"
                      ? `All (${jobs.length})`
                      : `${stage} (${jobs.filter((j) => j.status === stage).length})`
                  }
                  onClick={() => setStatusFilter(stage)}
                  color={statusFilter === stage ? "primary" : "default"}
                  variant={statusFilter === stage ? "filled" : "outlined"}
                  clickable
                />
              ))}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Board View */}
      {viewMode === "kanban" ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "repeat(3, 1fr)",
              xl: "repeat(5, 1fr)",
            },
            gap: 2,
            alignItems: "start",
          }}
        >
          {STAGES.map((stage) => {
            const columnJobs = filteredJobs.filter((j) => j.status === stage);
            return (
              <Box
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingId) {
                    handleStatusChange(draggingId, stage);
                    setDraggingId(null);
                  }
                }}
                sx={{
                  p: 1.5,
                  borderRadius: 3,
                  border: 1,
                  borderColor: "divider",
                  bgcolor: isDark ? "rgba(255,255,255,0.02)" : "#F1F5F9",
                  minHeight: 280,
                }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ px: 0.8, pb: 1.5 }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Box
                      sx={{
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        bgcolor: STAGE_META[stage].accent,
                      }}
                    />
                    <Typography variant="subtitle2" fontWeight={700}>
                      {stage}
                    </Typography>
                    <Chip label={columnJobs.length} size="small" />
                  </Stack>

                  <IconButton
                    size="small"
                    onClick={() => openCreateModal(stage)}
                    aria-label={`Add job to ${stage}`}
                  >
                    <AddRounded fontSize="small" />
                  </IconButton>
                </Stack>

                <Stack spacing={1.3}>
                  {columnJobs.map((job) => (
                    <Card
                      key={job._id}
                      draggable
                      onDragStart={() => setDraggingId(job._id)}
                      onDragEnd={() => setDraggingId(null)}
                      onClick={() => setDrawerJob(job)}
                      sx={{
                        cursor: "grab",
                        transition: "transform 0.15s ease, border-color 0.15s ease",
                        "&:hover": {
                          transform: "translateY(-2px)",
                          borderColor: "primary.main",
                        },
                      }}
                    >
                      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="flex-start"
                          sx={{ mb: 0.8 }}
                        >
                          <Typography variant="subtitle2" fontWeight={700} sx={{ pr: 1 }}>
                            {job.jobTitle}
                          </Typography>
                          {job.priority === "High" && (
                            <Chip label="High" size="small" color="error" variant="outlined" />
                          )}
                        </Stack>

                        <Typography variant="body2" color="primary.main" fontWeight={600}>
                          {job.company}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", mt: 0.4 }}
                        >
                          {job.location || "Remote / Flexible"}
                          {job.salary ? ` · ${job.salary}` : ""}
                        </Typography>

                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          sx={{ mt: 1.5 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Chip label={job.jobType || "Full-time"} size="small" variant="outlined" />
                          <TextField
                            select
                            size="small"
                            variant="standard"
                            value={job.status}
                            onChange={(e) => handleStatusChange(job._id, e.target.value)}
                            sx={{ minWidth: 88, "& .MuiInput-input": { fontSize: "0.75rem" } }}
                          >
                            {STAGES.map((s) => (
                              <MenuItem key={s} value={s} sx={{ fontSize: "0.8rem" }}>
                                {s}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}

                  {!loading && columnJobs.length === 0 && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ textAlign: "center", py: 3, display: "block" }}
                    >
                      Drop cards here
                    </Typography>
                  )}
                </Stack>
              </Box>
            );
          })}
        </Box>
      ) : (
        /* Table View */
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Company</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Type &amp; Location</TableCell>
                  <TableCell>Stage</TableCell>
                  <TableCell>Applied Date</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredJobs.map((job) => (
                  <TableRow
                    key={job._id}
                    hover
                    onClick={() => setDrawerJob(job)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell sx={{ fontWeight: 700 }}>{job.company}</TableCell>
                    <TableCell>{job.jobTitle}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{job.location || "—"}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {job.jobType || "Full-time"}
                      </Typography>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <TextField
                        select
                        size="small"
                        value={job.status}
                        onChange={(e) => handleStatusChange(job._id, e.target.value)}
                      >
                        {STAGES.map((s) => (
                          <MenuItem key={s} value={s}>
                            {s}
                          </MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell>
                      {job.applicationDate
                        ? new Date(job.applicationDate).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <IconButton size="small" onClick={() => openEditModal(job)}>
                        <EditOutlined fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteJob(job._id)}
                      >
                        <DeleteOutlineRounded fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredJobs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                      <Typography color="text.secondary">
                        No matching job applications found.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Slide-Over Detail Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(drawerJob)}
        onClose={() => setDrawerJob(null)}
        slotProps={{ paper: { sx: { width: { xs: "100%", sm: 440 }, p: 3 } } }}
      >
        {drawerJob && (
          <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Chip
                label={drawerJob.status}
                color={STAGE_META[drawerJob.status]?.color || "default"}
              />
              <IconButton onClick={() => setDrawerJob(null)}>
                <CloseRounded />
              </IconButton>
            </Stack>

            <Typography variant="h5" sx={{ mb: 0.5 }}>
              {drawerJob.jobTitle}
            </Typography>
            <Typography variant="subtitle1" color="primary.main" fontWeight={700} sx={{ mb: 2 }}>
              {drawerJob.company}
            </Typography>

            <Divider sx={{ mb: 2 }} />

            <Stack spacing={1.5} sx={{ flex: 1, overflowY: "auto" }}>
              <Grid container spacing={1.5}>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Location
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {drawerJob.location || "Not specified"}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Compensation
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {drawerJob.salary || "Not specified"}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Job Type
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {drawerJob.jobType || "Full-time"}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Priority
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {drawerJob.priority || "Medium"}
                  </Typography>
                </Grid>
              </Grid>

              {drawerJob.jobUrl && (
                <Button
                  variant="outlined"
                  size="small"
                  href={drawerJob.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  endIcon={<OpenInNewRounded />}
                  sx={{ alignSelf: "flex-start" }}
                >
                  Open Job Posting
                </Button>
              )}

              <Divider />

              <Box>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                  Notes
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-wrap" }}>
                  {drawerJob.notes || "No notes added yet."}
                </Typography>
              </Box>

              {drawerJob.jobDescription && (
                <Box>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                    Saved Job Description
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-wrap" }}>
                    {drawerJob.jobDescription}
                  </Typography>
                </Box>
              )}
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Stack spacing={1.2}>
              <Stack direction="row" spacing={1}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<TrackChangesRounded />}
                  onClick={() =>
                    navigate("/resume-analyzer", {
                      state: {
                        targetRole: `${drawerJob.jobTitle} at ${drawerJob.company}`,
                        jobDescription: drawerJob.jobDescription || drawerJob.notes || "",
                      },
                    })
                  }
                >
                  Match Resume
                </Button>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<RecordVoiceOverOutlined />}
                  onClick={() =>
                    navigate("/interviews", {
                      state: {
                        company: drawerJob.company,
                        jobTitle: drawerJob.jobTitle,
                      },
                    })
                  }
                >
                  Add Interview
                </Button>
              </Stack>
              <Stack direction="row" spacing={1}>
                <Button
                  fullWidth
                  variant="text"
                  startIcon={<EditOutlined />}
                  onClick={() => openEditModal(drawerJob)}
                >
                  Edit Details
                </Button>
                <Button
                  fullWidth
                  variant="text"
                  color="error"
                  startIcon={<DeleteOutlineRounded />}
                  onClick={() => handleDeleteJob(drawerJob._id)}
                >
                  Delete
                </Button>
              </Stack>
            </Stack>
          </Box>
        )}
      </Drawer>

      {/* Add / Edit Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingJob ? "Edit Job Application" : "Add New Job Application"}
        </DialogTitle>
        <Box component="form" onSubmit={handleSaveJob}>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Company Name"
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
                    label="Location"
                    fullWidth
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., Ahmedabad / Remote"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Salary / Package"
                    fullWidth
                    value={formData.salary}
                    onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                    placeholder="e.g., 8–12 LPA"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    select
                    label="Stage"
                    fullWidth
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    {STAGES.map((s) => (
                      <MenuItem key={s} value={s}>
                        {s}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    select
                    label="Job Type"
                    fullWidth
                    value={formData.jobType}
                    onChange={(e) => setFormData({ ...formData, jobType: e.target.value })}
                  >
                    {["Full-time", "Internship", "Remote", "Part-time", "Contract"].map((t) => (
                      <MenuItem key={t} value={t}>
                        {t}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    select
                    label="Priority"
                    fullWidth
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  >
                    {["High", "Medium", "Low"].map((p) => (
                      <MenuItem key={p} value={p}>
                        {p}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Application Date"
                    type="date"
                    fullWidth
                    slotProps={{ inputLabel: { shrink: true } }}
                    value={formData.applicationDate}
                    onChange={(e) => setFormData({ ...formData, applicationDate: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Job Posting URL"
                    fullWidth
                    value={formData.jobUrl}
                    onChange={(e) => setFormData({ ...formData, jobUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </Grid>
              </Grid>

              <TextField
                label="Job Description (Optional — enables 1-click Resume Matching)"
                multiline
                rows={3}
                fullWidth
                value={formData.jobDescription}
                onChange={(e) => setFormData({ ...formData, jobDescription: e.target.value })}
              />

              <TextField
                label="Notes"
                multiline
                rows={2}
                fullWidth
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Saving..." : editingJob ? "Save Changes" : "Add Application"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

export default JobTracker;
