import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import {
  AddRounded,
  AutoAwesomeRounded,
  CheckCircleOutlineRounded,
  CloseRounded,
  CloudUploadOutlined,
  DeleteOutlineRounded,
  DescriptionOutlined,
  ErrorOutlineRounded,
  LightbulbOutlined,
  PictureAsPdfOutlined,
  StarRounded,
  TrackChangesRounded,
  VisibilityOutlined,
} from "@mui/icons-material";
import api from "../services/api";
import ScoreRing from "../components/ScoreRing";

function ResumeAnalyzer() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const location = useLocation();

  const [resumes, setResumes] = useState([]);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [activeTab, setActiveTab] = useState(location.state?.jobDescription ? 1 : 0);

  const [versionTitle, setVersionTitle] = useState("");
  const [jobs, setJobs] = useState([]);
  const [targetRole, setTargetRole] = useState(location.state?.targetRole || "");
  const [jobDescription, setJobDescription] = useState(
    location.state?.jobDescription || ""
  );
  const [selectedJobId, setSelectedJobId] = useState("");
  const [textModalOpen, setTextModalOpen] = useState(false);

  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);

  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const selectActiveResume = (r, initialHasJD = false) => {
    setResume(r);
    if (r && !initialHasJD) {
      setTargetRole(r.lastTargetRole || "");
      setJobDescription(r.lastJobDescription || "");
    }
  };

  useEffect(() => {
    let active = true;
    const hasInitialJD = Boolean(location.state?.jobDescription);
    (async () => {
      const [listRes, jobsRes] = await Promise.allSettled([
        api.get("/resume/list"),
        api.get("/jobs"),
      ]);
      if (!active) return;

      if (listRes.status === "fulfilled") {
        const list = listRes.value.data?.resumes || [];
        setResumes(list);
        if (list.length > 0) {
          const primary = list.find((item) => item.isPrimary) || list[0];
          selectActiveResume(primary, hasInitialJD);
        }
      }

      if (jobsRes.status === "fulfilled") {
        const list = Array.isArray(jobsRes.value.data)
          ? jobsRes.value.data
          : jobsRes.value.data?.jobs || [];
        setJobs(list);
      }

      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [location.state?.jobDescription]);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  const handleFileUpload = async (file, replaceTargetId = null) => {
    if (!file) return;
    setFeedback({ type: "", message: "" });
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("resume", file);
      if (versionTitle.trim()) formData.append("title", versionTitle.trim());
      if (replaceTargetId) formData.append("replaceId", replaceTargetId);

      const uploadRes = await api.post("/resume/upload", formData);
      const uploadedResume = uploadRes.data?.resume;
      const extractedText = uploadRes.data?.extractedText;

      setAnalyzing(true);
      const analyzeRes = await api.post("/resume/analyze", {
        resumeId: uploadedResume?._id,
        resumeText: extractedText,
        jobDescription,
        targetRole,
      });

      const finalResume = analyzeRes.data?.resume || uploadedResume;
      const listRes = await api.get("/resume/list");
      const updatedList = listRes.data?.resumes || [];
      setResumes(updatedList);
      setResume(finalResume);
      setVersionTitle("");
      setFeedback({
        type: "success",
        message: replaceTargetId
          ? "Resume version replaced and re-analyzed."
          : "New resume version saved to cloud storage and analyzed!",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to upload resume.",
      });
    } finally {
      setUploading(false);
      setAnalyzing(false);
    }
  };

  const handleRunAnalysis = async (withJD = false) => {
    if (!resume?.extractedText) {
      setFeedback({ type: "error", message: "Please upload a resume first." });
      return;
    }

    if (withJD && jobDescription.trim().length < 25) {
      setFeedback({
        type: "error",
        message: "Paste a job description (at least 25 characters) to run JD matching.",
      });
      return;
    }

    setFeedback({ type: "", message: "" });
    setAnalyzing(true);

    try {
      const res = await api.post("/resume/analyze", {
        resumeId: resume._id,
        resumeText: resume.extractedText,
        jobDescription: withJD ? jobDescription : "",
        targetRole: withJD ? targetRole : "",
      });
      if (res.data?.resume) {
        const updated = res.data.resume;
        setResume(updated);
        setResumes((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      }
      setFeedback({
        type: "success",
        message: withJD
          ? "Resume-to-Job Description match completed!"
          : "ATS resume audit updated.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Analysis failed.",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSetPrimary = async (id) => {
    try {
      await api.put(`/resume/${id}/primary`);
      setResumes((prev) => prev.map((r) => ({ ...r, isPrimary: r._id === id })));
      setResume((prev) => (prev ? { ...prev, isPrimary: prev._id === id } : prev));
      setFeedback({ type: "success", message: "Primary resume updated." });
    } catch {
      setFeedback({ type: "error", message: "Could not set primary resume." });
    }
  };

  const handleDeleteResume = async (id) => {
    try {
      await api.delete(`/resume/${id}`);
      const listRes = await api.get("/resume/list");
      const nextList = listRes.data?.resumes || [];
      setResumes(nextList);
      const nextActive = nextList.find((r) => r.isPrimary) || nextList[0] || null;
      selectActiveResume(nextActive);
      setFeedback({ type: "success", message: "Resume version deleted." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Could not delete resume.",
      });
    }
  };

  const handleOpenPdfPreview = async () => {
    if (!resume?._id) return;
    if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    setPdfBlobUrl("");
    setPdfModalOpen(true);
    setPdfLoading(true);
    try {
      const res = await api.get(`/resume/${resume._id}/view`, { responseType: "blob" });
      setPdfBlobUrl(URL.createObjectURL(res.data));
    } catch {
      setFeedback({ type: "error", message: "Could not load original PDF preview." });
      setPdfModalOpen(false);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleSelectSavedJob = (jobId) => {
    setSelectedJobId(jobId);
    const found = jobs.find((j) => j._id === jobId);
    if (found) {
      setTargetRole(`${found.jobTitle} at ${found.company}`);
      if (found.jobDescription) {
        setJobDescription(found.jobDescription);
      }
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
            Resume Studio &amp; JD Matcher
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage multiple resume versions in MongoDB GridFS, audit ATS quality, and match against JDs.
          </Typography>
        </Box>

        {resume && (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button
              variant="outlined"
              startIcon={<PictureAsPdfOutlined />}
              onClick={handleOpenPdfPreview}
            >
              Preview File
            </Button>
            <Button
              variant="outlined"
              startIcon={<VisibilityOutlined />}
              onClick={() => setTextModalOpen(true)}
            >
              Extracted Text
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteOutlineRounded />}
              onClick={() => handleDeleteResume(resume._id)}
            >
              Delete Version
            </Button>
          </Stack>
        )}
      </Stack>

      {feedback.message && (
        <Alert
          severity={feedback.type || "info"}
          onClose={() => setFeedback({ type: "", message: "" })}
          sx={{ mb: 3, borderRadius: 2.5 }}
        >
          {feedback.message}
        </Alert>
      )}

      {/* Resume Versions Switcher */}
      {resumes.length > 0 && (
        <Card sx={{ mb: 2.5 }}>
          <CardContent sx={{ p: 2 }}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              flexWrap="wrap"
              gap={1.5}
            >
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mr: 1 }}>
                  Saved Versions ({resumes.length}):
                </Typography>
                {resumes.map((r) => (
                  <Chip
                    key={r._id}
                    icon={r.isPrimary ? <StarRounded sx={{ fontSize: 16 }} /> : undefined}
                    label={`${r.title || r.originalName} (${r.score ?? 0})`}
                    color={resume?._id === r._id ? "primary" : "default"}
                    variant={resume?._id === r._id ? "filled" : "outlined"}
                    onClick={() => selectActiveResume(r)}
                    clickable
                  />
                ))}
              </Stack>

              {resume && !resume.isPrimary && (
                <Button
                  size="small"
                  startIcon={<StarRounded />}
                  onClick={() => handleSetPrimary(resume._id)}
                >
                  Set as Primary
                </Button>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Upload Dropzone */}
      <Card
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          handleFileUpload(file, null);
        }}
        sx={{
          mb: 3,
          borderStyle: "dashed",
          borderWidth: 2,
          borderColor: dragActive ? "primary.main" : "divider",
          bgcolor: dragActive
            ? isDark
              ? "rgba(99,102,241,0.08)"
              : "rgba(79,70,229,0.04)"
            : "background.paper",
          transition: "all 0.2s ease",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, sm: 3.2 } }}>
          <Stack
            direction={{ xs: "column", lg: "row" }}
            alignItems={{ xs: "stretch", lg: "center" }}
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: 3,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: isDark ? "rgba(99,102,241,0.16)" : "rgba(79,70,229,0.09)",
                  color: "primary.main",
                  flexShrink: 0,
                }}
              >
                {uploading || analyzing ? (
                  <CircularProgress size={26} />
                ) : (
                  <CloudUploadOutlined fontSize="medium" />
                )}
              </Box>

              <Box>
                <Typography variant="h6" sx={{ fontSize: "1.02rem" }}>
                  {resume
                    ? `Selected: ${resume.title || resume.originalName}`
                    : "Upload your Resume (PDF or DOCX)"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {resume
                    ? `${resume.originalName} · ${Math.round((resume.fileSize || 0) / 1024)} KB`
                    : "Drag & drop your file here, or add a version label below (Max 10 MB)"}
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.2}
              alignItems={{ xs: "stretch", sm: "center" }}
            >
              <TextField
                size="small"
                placeholder="Version label (e.g. Backend CV)"
                value={versionTitle}
                onChange={(e) => setVersionTitle(e.target.value)}
                sx={{ minWidth: 210 }}
              />

              <Button
                component="label"
                variant={resume ? "outlined" : "contained"}
                startIcon={<AddRounded />}
                disabled={uploading}
              >
                Add Version
                <input
                  hidden
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={(e) => handleFileUpload(e.target.files?.[0], null)}
                />
              </Button>

              {resume && (
                <>
                  <Button component="label" variant="outlined" disabled={uploading}>
                    Replace Selected
                    <input
                      hidden
                      type="file"
                      accept=".pdf,.docx,.doc"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], resume._id)}
                    />
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<AutoAwesomeRounded />}
                    disabled={analyzing}
                    onClick={() => handleRunAnalysis(false)}
                  >
                    {analyzing ? "Analyzing..." : "Re-Run ATS"}
                  </Button>
                </>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {!loading && resume && (
        <>
          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab
              icon={<DescriptionOutlined fontSize="small" />}
              iconPosition="start"
              label="General ATS Audit"
            />
            <Tab
              icon={<TrackChangesRounded fontSize="small" />}
              iconPosition="start"
              label="Job Description Match"
            />
          </Tabs>

          {activeTab === 0 && (
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Card sx={{ height: "100%" }}>
                  <CardContent sx={{ p: 3, textAlign: "center" }}>
                    <ScoreRing score={resume.score || 0} size={148} strokeWidth={11} />
                    <Stack
                      direction="row"
                      justifyContent="center"
                      spacing={1}
                      sx={{ mt: 2, mb: 1.5 }}
                    >
                      <Chip
                        label={`ATS: ${resume.atsCompatibility || "Unknown"}`}
                        color={
                          resume.atsCompatibility === "High"
                            ? "success"
                            : resume.atsCompatibility === "Medium"
                            ? "warning"
                            : "error"
                        }
                      />
                      <Chip
                        label={
                          resume.analysisSource === "built-in"
                            ? "Smart Engine"
                            : `AI: ${resume.analysisSource}`
                        }
                        variant="outlined"
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                      {resume.summary || "Run ATS audit to generate an executive summary."}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, md: 8 }}>
                <Stack spacing={2.5}>
                  <Card>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h6" sx={{ mb: 1.5 }}>
                        Detected Technical &amp; Domain Skills ({(resume.skills || []).length})
                      </Typography>
                      {(resume.skills || []).length === 0 ? (
                        <Typography variant="body2" color="text.secondary">
                          No recognizable skills detected yet.
                        </Typography>
                      ) : (
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                          {resume.skills.map((skill) => (
                            <Chip
                              key={skill}
                              label={skill}
                              color="primary"
                              variant="outlined"
                              size="small"
                            />
                          ))}
                        </Stack>
                      )}
                    </CardContent>
                  </Card>

                  <Grid container spacing={2.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Card sx={{ height: "100%" }}>
                        <CardContent sx={{ p: 2.8 }}>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                            <CheckCircleOutlineRounded color="success" fontSize="small" />
                            <Typography variant="subtitle1" fontWeight={700}>
                              Strengths
                            </Typography>
                          </Stack>
                          <Stack spacing={1}>
                            {(resume.strengths || []).map((item, i) => (
                              <Typography key={i} variant="body2" color="text.secondary">
                                • {item}
                              </Typography>
                            ))}
                          </Stack>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Card sx={{ height: "100%" }}>
                        <CardContent sx={{ p: 2.8 }}>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                            <ErrorOutlineRounded color="warning" fontSize="small" />
                            <Typography variant="subtitle1" fontWeight={700}>
                              Areas to Strengthen
                            </Typography>
                          </Stack>
                          <Stack spacing={1}>
                            {(resume.weaknesses || []).map((item, i) => (
                              <Typography key={i} variant="body2" color="text.secondary">
                                • {item}
                              </Typography>
                            ))}
                          </Stack>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>

                  <Card>
                    <CardContent sx={{ p: 3 }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                        <LightbulbOutlined color="primary" fontSize="small" />
                        <Typography variant="h6">Actionable Improvement Plan</Typography>
                      </Stack>
                      <Stack spacing={1.2}>
                        {(resume.suggestions || []).map((s, idx) => (
                          <Box
                            key={idx}
                            sx={{
                              p: 1.4,
                              borderRadius: 2,
                              border: 1,
                              borderColor: "divider",
                              display: "flex",
                              gap: 1.2,
                            }}
                          >
                            <Typography className="mono-num" color="primary.main" fontWeight={700}>
                              0{idx + 1}
                            </Typography>
                            <Typography variant="body2">{s}</Typography>
                          </Box>
                        ))}
                      </Stack>
                    </CardContent>
                  </Card>
                </Stack>
              </Grid>
            </Grid>
          )}

          {activeTab === 1 && (
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Card sx={{ height: "100%" }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" sx={{ mb: 0.6 }}>
                      Target Job Description
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                      Pick a saved job from your tracker or paste any job posting below.
                    </Typography>

                    <Stack spacing={2}>
                      {jobs.length > 0 && (
                        <TextField
                          select
                          label="Load from Tracked Jobs (Optional)"
                          value={selectedJobId}
                          onChange={(e) => handleSelectSavedJob(e.target.value)}
                          fullWidth
                        >
                          <MenuItem value="">— Select a tracked job —</MenuItem>
                          {jobs.map((job) => (
                            <MenuItem key={job._id} value={job._id}>
                              {job.jobTitle} @ {job.company}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}

                      <TextField
                        label="Target Role Title"
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                        placeholder="e.g., Full-Stack MERN Developer"
                        fullWidth
                      />

                      <TextField
                        label="Paste Job Description"
                        multiline
                        rows={8}
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Paste requirements, tech stack, and responsibilities here..."
                        fullWidth
                      />

                      <Button
                        variant="contained"
                        size="large"
                        startIcon={
                          analyzing ? (
                            <CircularProgress size={18} color="inherit" />
                          ) : (
                            <TrackChangesRounded />
                          )
                        }
                        disabled={analyzing}
                        onClick={() => handleRunAnalysis(true)}
                      >
                        {analyzing ? "Comparing Resume & JD..." : "Calculate Match Score"}
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Card sx={{ height: "100%" }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      Match Breakdown
                    </Typography>

                    {typeof resume.jdMatchScore === "number" ? (
                      <Stack spacing={2.5}>
                        <Stack direction="row" spacing={2.5} alignItems="center">
                          <ScoreRing
                            score={resume.jdMatchScore}
                            size={118}
                            strokeWidth={9}
                            label="JD Match %"
                          />
                          <Box>
                            <Typography variant="subtitle1" fontWeight={700}>
                              {resume.lastTargetRole || "Target Role Match"}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {(resume.matchedKeywords || []).length} matched keywords ·{" "}
                              {(resume.missingKeywords || []).length} missing keywords
                            </Typography>
                          </Box>
                        </Stack>

                        <Divider />

                        <Box>
                          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                            Matched Keywords
                          </Typography>
                          <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap>
                            {(resume.matchedKeywords || []).length === 0 ? (
                              <Typography variant="caption" color="text.secondary">
                                None detected.
                              </Typography>
                            ) : (
                              resume.matchedKeywords.map((kw) => (
                                <Chip key={kw} label={kw} size="small" color="success" variant="outlined" />
                              ))
                            )}
                          </Stack>
                        </Box>

                        <Box>
                          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                            Missing Keywords to Add
                          </Typography>
                          <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap>
                            {(resume.missingKeywords || []).length === 0 ? (
                              <Typography variant="caption" color="success.main">
                                Great coverage — no critical gaps found!
                              </Typography>
                            ) : (
                              resume.missingKeywords.map((kw) => (
                                <Chip key={kw} label={kw} size="small" color="warning" variant="outlined" />
                              ))
                            )}
                          </Stack>
                        </Box>

                        {(resume.jdRecommendations || []).length > 0 && (
                          <Box>
                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                              Tailoring Advice
                            </Typography>
                            <Stack spacing={0.8}>
                              {resume.jdRecommendations.map((rec, i) => (
                                <Typography key={i} variant="body2" color="text.secondary">
                                  • {rec}
                                </Typography>
                              ))}
                            </Stack>
                          </Box>
                        )}
                      </Stack>
                    ) : (
                      <Box
                        sx={{
                          p: 4,
                          textAlign: "center",
                          borderRadius: 3,
                          border: 1,
                          borderStyle: "dashed",
                          borderColor: "divider",
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          Paste a Job Description on the left and click &ldquo;Calculate Match Score&rdquo;
                          to see your keyword match percentage and missing skills.
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}
        </>
      )}

      {/* Extracted Text Dialog */}
      <Dialog
        open={textModalOpen}
        onClose={() => setTextModalOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          Extracted Resume Text
          <IconButton onClick={() => setTextModalOpen(false)}>
            <CloseRounded />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Typography
            variant="body2"
            sx={{ whiteSpace: "pre-wrap", fontFamily: '"JetBrains Mono", monospace', fontSize: "0.82rem" }}
          >
            {resume?.extractedText || "No text available."}
          </Typography>
        </DialogContent>
      </Dialog>

      {/* Inline PDF Preview Modal */}
      <Dialog
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {resume?.originalName || "Resume Preview"}
          <IconButton onClick={() => setPdfModalOpen(false)}>
            <CloseRounded />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {pdfLoading ? (
            <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
              <CircularProgress />
            </Stack>
          ) : pdfBlobUrl ? (
            <Box
              component="iframe"
              src={pdfBlobUrl}
              title="My Resume Preview"
              sx={{ width: "100%", height: "72vh", border: 0, borderRadius: 2 }}
            />
          ) : (
            <Typography variant="body2" color="text.secondary">
              Preview unavailable.
            </Typography>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

export default ResumeAnalyzer;
