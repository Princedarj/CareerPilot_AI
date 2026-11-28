import { useEffect, useMemo, useState } from "react";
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
  IconButton,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  CloseRounded,
  DeleteOutlineRounded,
  DownloadRounded,
  OpenInNewRounded,
  SearchRounded,
  VisibilityOutlined,
} from "@mui/icons-material";
import api from "../../services/api";

function AdminResumes() {
  const [resumes, setResumes] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [selectedResume, setSelectedResume] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [blobUrl, setBlobUrl] = useState("");
  const [previewType, setPreviewType] = useState("");
  const [fileNotice, setFileNotice] = useState("");

  useEffect(() => {
    const loadResumes = async () => {
      try {
        const res = await api.get("/admin/resumes");
        setResumes(res.data?.resumes || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load resumes.");
      }
    };
    loadResumes();
  }, []);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resumes.filter(
      (r) =>
        !q ||
        r.originalName?.toLowerCase().includes(q) ||
        r.userId?.name?.toLowerCase().includes(q) ||
        r.userId?.email?.toLowerCase().includes(q)
    );
  }, [resumes, search]);

  const handleClosePreview = () => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    setBlobUrl("");
    setPreviewType("");
    setFileNotice("");
    setSelectedResume(null);
  };

  const handleOpenPreview = async (resume) => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    setBlobUrl("");
    setPreviewType("");
    setFileNotice("");
    setSelectedResume(resume);
    setPreviewLoading(true);

    try {
      const res = await api.get(`/admin/resumes/${resume._id}/view`, {
        responseType: "blob",
      });
      const mime = res.data?.type || resume.fileType || "";
      const url = URL.createObjectURL(res.data);
      setBlobUrl(url);
      setPreviewType(mime);
    } catch (err) {
      let msg = "Physical file not found on server; showing extracted text and ATS audit instead.";
      const data = err?.response?.data;
      if (data instanceof Blob) {
        try {
          const text = await data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) msg = parsed.message;
        } catch {
          // Keep default notice
        }
      } else if (data?.message) {
        msg = data.message;
      }
      setFileNotice(msg);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDeleteResume = async (resumeId) => {
    try {
      await api.delete(`/admin/resumes/${resumeId}`);
      setResumes((prev) => prev.filter((r) => r._id !== resumeId));
      if (selectedResume?._id === resumeId) handleClosePreview();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete resume.");
    }
  };

  const isPdf =
    previewType.includes("pdf") ||
    (selectedResume?.originalName || "").toLowerCase().endsWith(".pdf");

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
            Resumes Audit
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {resumes.length} resumes stored and analyzed on the platform.
          </Typography>
        </Box>

        <TextField
          size="small"
          placeholder="Search user or filename..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: { sm: 300 } }}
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
      </Stack>

      {error && (
        <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2.5, borderRadius: 2.5 }}>
          {error}
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: 0 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Candidate</TableCell>
                  <TableCell>File Name</TableCell>
                  <TableCell>Score</TableCell>
                  <TableCell>ATS Rating</TableCell>
                  <TableCell>Skills</TableCell>
                  <TableCell align="right">File</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r._id} hover>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={700}>
                        {r.userId?.name || "Unknown"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {r.userId?.email || ""}
                      </Typography>
                    </TableCell>
                    <TableCell>{r.originalName}</TableCell>
                    <TableCell className="mono-num" sx={{ fontWeight: 700 }}>
                      {r.score ?? 0}/100
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={r.atsCompatibility || "Unknown"}
                        size="small"
                        color={
                          r.atsCompatibility === "High"
                            ? "success"
                            : r.atsCompatibility === "Medium"
                            ? "warning"
                            : "default"
                        }
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>{(r.skills || []).length}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<VisibilityOutlined sx={{ fontSize: 16 }} />}
                          onClick={() => handleOpenPreview(r)}
                        >
                          View
                        </Button>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteResume(r._id)}
                          aria-label="Delete resume"
                        >
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                      <Typography color="text.secondary">No resumes found.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* In-App Resume Preview & Audit Modal */}
      <Dialog
        open={Boolean(selectedResume)}
        onClose={handleClosePreview}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" noWrap>
              {selectedResume?.originalName || "Resume Preview"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {selectedResume?.userId?.name || "Candidate"} ({selectedResume?.userId?.email || ""})
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center">
            {blobUrl && (
              <>
                <Button
                  size="small"
                  variant="outlined"
                  component="a"
                  href={blobUrl}
                  download={selectedResume?.originalName || "resume"}
                  startIcon={<DownloadRounded />}
                >
                  Download
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  component="a"
                  href={blobUrl}
                  target="_blank"
                  rel="noreferrer"
                  endIcon={<OpenInNewRounded />}
                >
                  Open Tab
                </Button>
              </>
            )}
            <IconButton onClick={handleClosePreview} aria-label="Close preview">
              <CloseRounded />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {previewLoading ? (
            <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }} spacing={2}>
              <CircularProgress />
              <Typography variant="body2" color="text.secondary">
                Loading resume file...
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={2.5}>
              {fileNotice && (
                <Alert severity="info" sx={{ borderRadius: 2 }}>
                  {fileNotice}
                </Alert>
              )}

              {blobUrl && isPdf && (
                <Box
                  component="iframe"
                  src={blobUrl}
                  title="Resume PDF Preview"
                  sx={{
                    width: "100%",
                    height: "65vh",
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 2,
                    bgcolor: "#fff",
                  }}
                />
              )}

              {blobUrl && !isPdf && (
                <Alert severity="info" sx={{ borderRadius: 2 }}>
                  Inline browser preview is available for PDF files. Use{" "}
                  <strong>Download</strong> above to open this DOCX/DOC file, or review the
                  extracted text and ATS audit below.
                </Alert>
              )}

              {/* Always show ATS Audit + Extracted Text */}
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip label={`Score: ${selectedResume?.score ?? 0}/100`} color="primary" />
                <Chip
                  label={`ATS: ${selectedResume?.atsCompatibility || "Unknown"}`}
                  color={
                    selectedResume?.atsCompatibility === "High"
                      ? "success"
                      : selectedResume?.atsCompatibility === "Medium"
                      ? "warning"
                      : "default"
                  }
                  variant="outlined"
                />
                {(selectedResume?.skills || []).map((skill) => (
                  <Chip key={skill} label={skill} size="small" variant="outlined" />
                ))}
              </Stack>

              {selectedResume?.summary && (
                <Box>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                    AI Summary
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedResume.summary}
                  </Typography>
                </Box>
              )}

              <Divider />

              <Box>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                  Extracted Resume Text
                </Typography>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    border: 1,
                    borderColor: "divider",
                    maxHeight: 280,
                    overflowY: "auto",
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      whiteSpace: "pre-wrap",
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: "0.8rem",
                    }}
                  >
                    {selectedResume?.extractedText || "No extracted text available."}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

export default AdminResumes;
