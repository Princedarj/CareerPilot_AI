import { useEffect, useMemo, useState } from "react";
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
  Typography,
} from "@mui/material";
import { DeleteOutlineRounded, SearchRounded } from "@mui/icons-material";
import api from "../../services/api";

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  let currentAdminId = "";
  try {
    currentAdminId = JSON.parse(localStorage.getItem("adminUser") || "{}")?.id || "";
  } catch {
    currentAdminId = "";
  }

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const res = await api.get("/admin/users");
        setUsers(res.data?.users || []);
      } catch (err) {
        setFeedback({
          type: "error",
          message: err.response?.data?.message || "Failed to load users.",
        });
      }
    };
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.targetRole?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleRoleChange = async (userId, role) => {
    setBusyId(userId);
    setFeedback({ type: "", message: "" });
    try {
      const res = await api.patch(`/admin/users/${userId}/role`, { role });
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, role: res.data.user.role } : u))
      );
      setFeedback({ type: "success", message: "User role updated." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to update role.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      setFeedback({ type: "success", message: `Deleted ${deleteTarget.email} and related data.` });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to delete user.",
      });
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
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
            Users Directory
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {users.length} registered accounts in MongoDB.
          </Typography>
        </Box>

        <TextField
          size="small"
          placeholder="Search name, email, or role..."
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

      {feedback.message && (
        <Alert
          severity={feedback.type || "info"}
          onClose={() => setFeedback({ type: "", message: "" })}
          sx={{ mb: 2.5, borderRadius: 2.5 }}
        >
          {feedback.message}
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: 0 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Target Role</TableCell>
                  <TableCell>Account Role</TableCell>
                  <TableCell>Joined</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((u) => {
                  const isSelf = u._id === currentAdminId;
                  return (
                    <TableRow key={u._id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>
                        {u.name}{" "}
                        {isSelf && <Chip label="You" size="small" color="primary" sx={{ ml: 0.5 }} />}
                      </TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{u.targetRole || "—"}</TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          disabled={isSelf || busyId === u._id}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          sx={{ minWidth: 100 }}
                        >
                          <MenuItem value="user">user</MenuItem>
                          <MenuItem value="admin">admin</MenuItem>
                        </TextField>
                      </TableCell>
                      <TableCell>
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="error"
                          disabled={isSelf || busyId === u._id}
                          onClick={() => setDeleteTarget(u)}
                          aria-label="Delete user"
                        >
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                      <Typography color="text.secondary">No users found.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete User Account?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently delete <strong>{deleteTarget?.email}</strong> along with all their
            resumes, tracked jobs, and scheduled interviews.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleConfirmDelete}>
            Delete Permanently
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default AdminUsers;
