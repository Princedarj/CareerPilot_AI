import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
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
import { DeleteOutlineRounded, SearchRounded } from "@mui/icons-material";
import api from "../../services/api";

const STATUS_COLOR = {
  Saved: "default",
  Applied: "primary",
  Interview: "warning",
  Offer: "success",
  Rejected: "error",
};

function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadJobs = async () => {
      try {
        const res = await api.get("/admin/jobs");
        setJobs(res.data?.jobs || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load tracked jobs.");
      }
    };
    loadJobs();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter(
      (j) =>
        !q ||
        j.company?.toLowerCase().includes(q) ||
        j.jobTitle?.toLowerCase().includes(q) ||
        j.user?.name?.toLowerCase().includes(q)
    );
  }, [jobs, search]);

  const handleDeleteJob = async (jobId) => {
    try {
      await api.delete(`/admin/jobs/${jobId}`);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete job.");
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
            Jobs Monitor
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {jobs.length} total applications tracked by platform users.
          </Typography>
        </Box>

        <TextField
          size="small"
          placeholder="Search company, role, or candidate..."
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
                  <TableCell>Company</TableCell>
                  <TableCell>Job Title</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Stage</TableCell>
                  <TableCell>Updated</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((j) => (
                  <TableRow key={j._id} hover>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={700}>
                        {j.user?.name || "Unknown"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {j.user?.email || ""}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{j.company}</TableCell>
                    <TableCell>{j.jobTitle}</TableCell>
                    <TableCell>{j.location || "—"}</TableCell>
                    <TableCell>
                      <Chip
                        label={j.status}
                        size="small"
                        color={STATUS_COLOR[j.status] || "default"}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      {j.updatedAt ? new Date(j.updatedAt).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteJob(j._id)}
                        aria-label="Delete job"
                      >
                        <DeleteOutlineRounded fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                      <Typography color="text.secondary">No applications found.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
}

export default AdminJobs;
