import React, { useEffect, useState } from "react";
import api from "../api/apiClient";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import IconButton from "@mui/material/IconButton";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import MenuItem from "@mui/material/MenuItem";
import Chip from "@mui/material/Chip";

const TYPES = ["PRODUCT_SERVICE", "DISEASE", "PROCEDURE", "RESULT"];
const STATUSES = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELED"];

type SupportRequest = {
    id: number;
    userId: number;
    medicalRecordId?: number | null;
    type: string;
    status: string;
    description: string;
    specialty?: string | null;
    attachments?: string[];
    scheduledDate?: string | null;
    timeSlot?: string | null;
    note?: string | null;
    createdAt?: string;
    user?: { fullName?: string | null; phone?: string | null; email?: string | null } | null;
    medicalRecord?: {
        id: number;
        medicalRecordName?: string | null;
        sid?: string | null;
        visitDate?: string | null;
    } | null;
};

type SupportFilters = {
    userId: string;
    type: string;
    status: string;
    from: string;
    to: string;
};

type SupportForm = {
    userId: string;
    medicalRecordId: string;
    type: string;
    status: string;
    description: string;
    specialty: string;
    attachments: string;
    scheduledDate: string;
    timeSlot: string;
    note: string;
};

function formatDate(dateStr: string | null | undefined) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleString();
}

function getStatusChipColor(status?: string) {
    switch (status) {
        case "PENDING":
            return "warning";
        case "CONFIRMED":
            return "info";
        case "IN_PROGRESS":
            return "secondary";
        case "COMPLETED":
            return "success";
        case "CANCELED":
            return "error";
        default:
            return "default";
    }
}

export default function Support() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<SupportRequest[]>([]);

    const [filters, setFilters] = useState<SupportFilters>({
        userId: "",
        type: "",
        status: "",
        from: "",
        to: "",
    });

    const [viewOpen, setViewOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [createOpen, setCreateOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [selected, setSelected] = useState<SupportRequest | null>(null);
    const [form, setForm] = useState<SupportForm>({
        userId: "",
        medicalRecordId: "",
        type: "",
        status: "",
        description: "",
        specialty: "",
        attachments: "",
        scheduledDate: "",
        timeSlot: "",
        note: "",
    });

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const q = new URLSearchParams();
            if (filters.userId) q.set("userId", filters.userId);
            if (filters.type) q.set("type", filters.type);
            if (filters.status) q.set("status", filters.status);
            if (filters.from) q.set("from", filters.from);
            if (filters.to) q.set("to", filters.to);
            const res = await api.get(`/support-requests?${q.toString()}`);
            setItems(res.data?.data || []);
        } catch (e) {
            console.error(e);
            setError("Không tải được danh sách support requests");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const openView = async (it: SupportRequest) => {
        setSelected(null);
        setViewOpen(true);
        try {
            const res = await api.get(`/support-requests/${it.id}`);
            setSelected(res.data?.data || it);
        } catch (e) {
            console.error(e);
            setSelected(it);
        }
    };

    const openEdit = async (it: SupportRequest) => {
        setSelected(null);
        setEditOpen(true);
        try {
            const res = await api.get(`/support-requests/${it.id}`);
            const full = res.data?.data || it;
            setSelected(full);
            setForm({
                userId: full.userId || "",
                medicalRecordId: full.medicalRecordId || "",
                type: full.type || "",
                status: full.status || "",
                description: full.description || "",
                specialty: full.specialty || "",
                attachments: (full.attachments || []).join(","),
                scheduledDate: full.scheduledDate ? full.scheduledDate.split("T")[0] : "",
                timeSlot: full.timeSlot || "",
                note: full.note || "",
            });
        } catch (e) {
            console.error(e);
            setSelected(it);
        }
    };

    const handleCreate = async () => {
        try {
            const payload: any = { ...form };
            // attachments as CSV -> array
            if (payload.attachments)
                payload.attachments = String(payload.attachments)
                    .split(",")
                    .map((s: string) => s.trim())
                    .filter(Boolean);
            const res = await api.post(`/support-requests`, payload);
            const created = res.data?.data;
            if (created) setItems((prev) => [created, ...prev]);
            setCreateOpen(false);
        } catch (e) {
            console.error(e);
            alert("Lỗi tạo support request");
        }
    };

    const handleEdit = async () => {
        if (!selected) return;
        try {
            const { userId, ...rest } = form;
            const payload: any = { ...rest };
            if (payload.attachments)
                payload.attachments = String(payload.attachments)
                    .split(",")
                    .map((s: string) => s.trim())
                    .filter(Boolean);
            const res = await api.patch(`/support-requests/${selected.id}`, payload);
            const updated = res.data?.data;
            setItems((prev) =>
                prev.map((it) => (String(it.id) === String(updated.id) ? updated : it)),
            );
            setEditOpen(false);
        } catch (e: any) {
            console.error(e);
            alert(e?.response?.data?.message || "Lỗi lưu");
        }
    };

    const handleDelete = async (targetId?: number | string) => {
        const id = targetId || selected?.id;
        if (!id) return;
        try {
            await api.delete(`/support-requests/${id}`);
            setItems((prev) => prev.filter((it) => String(it.id) !== String(id)));
            setDeleteOpen(false);
            setViewOpen(false);
            setEditOpen(false);
        } catch (e) {
            console.error(e);
            alert("Lỗi xóa");
        }
    };

    return (
        <Box>
            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2 }}
            >
                <Box>
                    <Typography variant="h4">Support Requests</Typography>
                    <Typography variant="body2" color="text.secondary">
                        Quản lý yêu cầu hỗ trợ
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                    <Button variant="outlined" onClick={() => setCreateOpen(true)}>
                        Tạo
                    </Button>
                    <Button variant="contained" onClick={fetchData} disabled={loading}>
                        Tải lại
                    </Button>
                </Stack>
            </Stack>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                        label="UserId"
                        value={filters.userId}
                        onChange={(e) => setFilters((s) => ({ ...s, userId: e.target.value }))}
                    />
                    <TextField
                        label="Type"
                        select
                        value={filters.type}
                        onChange={(e) => setFilters((s) => ({ ...s, type: e.target.value }))}
                    >
                        <MenuItem value="">All</MenuItem>
                        {TYPES.map((t) => (
                            <MenuItem key={t} value={t}>
                                {t}
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        label="Status"
                        select
                        value={filters.status}
                        onChange={(e) => setFilters((s) => ({ ...s, status: e.target.value }))}
                    >
                        <MenuItem value="">All</MenuItem>
                        {STATUSES.map((s) => (
                            <MenuItem key={s} value={s}>
                                {s}
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        label="From"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        value={filters.from}
                        onChange={(e) => setFilters((s) => ({ ...s, from: e.target.value }))}
                    />
                    <TextField
                        label="To"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        value={filters.to}
                        onChange={(e) => setFilters((s) => ({ ...s, to: e.target.value }))}
                    />
                    <Button variant="contained" onClick={fetchData}>
                        Lọc
                    </Button>
                </Stack>
            </Paper>

            {loading ? (
                <CircularProgress />
            ) : error ? (
                <Alert severity="error">{error}</Alert>
            ) : (
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>ID</TableCell>
                                <TableCell>User</TableCell>
                                <TableCell>Số điện thoại</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Created</TableCell>
                                <TableCell align="right">Thao tác</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {items.map((it) => (
                                <TableRow key={String(it.id)}>
                                    <TableCell>{it.id}</TableCell>
                                    <TableCell>{it.user?.fullName || `#${it.userId}`}</TableCell>
                                    <TableCell>{it.user?.phone || "-"}</TableCell>
                                    <TableCell>{it.type}</TableCell>
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            label={it.status}
                                            color={getStatusChipColor(it.status)}
                                        />
                                    </TableCell>
                                    <TableCell>{formatDate(it.createdAt)}</TableCell>
                                    <TableCell align="right">
                                        <Stack
                                            direction="row"
                                            spacing={1}
                                            justifyContent="flex-end"
                                        >
                                            <IconButton
                                                size="small"
                                                onClick={() => openView(it)}
                                                title="Xem"
                                            >
                                                <VisibilityIcon fontSize="small" />
                                            </IconButton>
                                            <IconButton
                                                size="small"
                                                onClick={() => openEdit(it)}
                                                title="Sửa"
                                            >
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                            <IconButton
                                                size="small"
                                                onClick={() => {
                                                    setSelected(it);
                                                    setDeleteOpen(true);
                                                }}
                                                title="Xóa"
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* View dialog */}
            <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Chi tiết support request</DialogTitle>
                <DialogContent dividers>
                    {selected ? (
                        <Stack spacing={1}>
                            <Typography>
                                <strong>ID:</strong> {selected.id}
                            </Typography>
                            <Typography>
                                <strong>User:</strong>{" "}
                                {selected.user?.fullName || `#${selected.userId}`}
                            </Typography>
                            <Typography>
                                <strong>Số điện thoại:</strong> {selected.user?.phone || "-"}
                            </Typography>
                            <Typography>
                                <strong>Email:</strong> {selected.user?.email || "-"}
                            </Typography>
                            <Typography>
                                <strong>Type:</strong> {selected.type}
                            </Typography>
                            <Box>
                                <Typography component="span" sx={{ mr: 1, fontWeight: 700 }}>
                                    Status:
                                </Typography>
                                <Chip
                                    size="small"
                                    label={selected.status}
                                    color={getStatusChipColor(selected.status)}
                                />
                            </Box>
                            <Typography>
                                <strong>Description:</strong> {selected.description}
                            </Typography>
                            <Typography>
                                <strong>Specialty:</strong> {selected.specialty || "-"}
                            </Typography>
                            <Typography>
                                <strong>Medical Record:</strong>{" "}
                                {selected.medicalRecord
                                    ? `#${selected.medicalRecord.id} ${selected.medicalRecord.medicalRecordName || ""}`
                                    : "-"}
                            </Typography>
                            <Typography>
                                <strong>SID:</strong> {selected.medicalRecord?.sid || "-"}
                            </Typography>
                            <Typography>
                                <strong>Scheduled Date:</strong>{" "}
                                {formatDate(selected.scheduledDate)}
                            </Typography>
                            <Typography>
                                <strong>Time Slot:</strong> {selected.timeSlot || "-"}
                            </Typography>
                            <Typography>
                                <strong>Note:</strong> {selected.note || "-"}
                            </Typography>
                            <Typography>
                                <strong>Attachments:</strong>{" "}
                                {(selected.attachments || []).length === 0 ? (
                                    "-"
                                ) : (
                                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                                        {(selected.attachments || []).map((url) => (
                                            <Box key={url} sx={{ width: 120 }}>
                                                <a
                                                    href={url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    title={url}
                                                    aria-label={url}
                                                >
                                                    <Box
                                                        component="img"
                                                        src={url}
                                                        alt={url}
                                                        sx={{
                                                            width: 120,
                                                            height: 90,
                                                            objectFit: "cover",
                                                            borderRadius: 1,
                                                            display: "block",
                                                            border: "1px solid #ddd",
                                                        }}
                                                    />
                                                </a>
                                            </Box>
                                        ))}
                                    </Stack>
                                )}
                            </Typography>
                        </Stack>
                    ) : (
                        <CircularProgress />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewOpen(false)}>Đóng</Button>
                    <Button
                        variant="contained"
                        onClick={() => {
                            setViewOpen(false);
                            setEditOpen(true);
                            setForm({
                                userId: selected?.userId ? String(selected.userId) : "",
                                medicalRecordId: selected?.medicalRecordId
                                    ? String(selected.medicalRecordId)
                                    : "",
                                type: selected?.type || "",
                                status: selected?.status || "",
                                description: selected?.description || "",
                                specialty: selected?.specialty || "",
                                attachments: (selected?.attachments || []).join(","),
                                scheduledDate: selected?.scheduledDate
                                    ? selected.scheduledDate.split("T")[0]
                                    : "",
                                timeSlot: selected?.timeSlot || "",
                                note: selected?.note || "",
                            });
                        }}
                    >
                        Chỉnh sửa
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete dialog */}
            <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Xác nhận xóa</DialogTitle>
                <DialogContent dividers>
                    <Typography>
                        Bạn có chắc muốn xóa support request #{selected?.id} không?
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteOpen(false)}>Hủy</Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={() => handleDelete(selected?.id)}
                    >
                        Xóa
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Edit dialog */}
            <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Chỉnh sửa support request</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="UserId"
                            value={form.userId}
                            fullWidth
                            disabled
                        />
                        <TextField
                            label="MedicalRecordId"
                            value={form.medicalRecordId}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, medicalRecordId: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Type"
                            select
                            value={form.type}
                            onChange={(e) => setForm((s) => ({ ...s, type: e.target.value }))}
                            fullWidth
                        >
                            {TYPES.map((t) => (
                                <MenuItem key={t} value={t}>
                                    {t}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="Status"
                            select
                            value={form.status}
                            onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}
                            fullWidth
                        >
                            <MenuItem value="">--</MenuItem>
                            {STATUSES.map((s) => (
                                <MenuItem key={s} value={s}>
                                    {s}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="Description"
                            value={form.description}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, description: e.target.value }))
                            }
                            fullWidth
                            multiline
                            rows={3}
                        />
                        <TextField
                            label="Attachments (comma)"
                            value={form.attachments}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, attachments: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="ScheduledDate"
                            type="date"
                            InputLabelProps={{ shrink: true }}
                            value={form.scheduledDate}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, scheduledDate: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="TimeSlot"
                            value={form.timeSlot}
                            onChange={(e) => setForm((s) => ({ ...s, timeSlot: e.target.value }))}
                            fullWidth
                        />
                        <TextField
                            label="Note"
                            value={form.note}
                            onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
                            fullWidth
                            multiline
                            rows={2}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditOpen(false)}>Hủy</Button>
                    <Button variant="contained" onClick={handleEdit}>
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Create dialog */}
            <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Tạo support request</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="UserId"
                            value={form.userId}
                            onChange={(e) => setForm((s) => ({ ...s, userId: e.target.value }))}
                            fullWidth
                        />
                        <TextField
                            label="MedicalRecordId"
                            value={form.medicalRecordId}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, medicalRecordId: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Type"
                            select
                            value={form.type}
                            onChange={(e) => setForm((s) => ({ ...s, type: e.target.value }))}
                            fullWidth
                        >
                            {TYPES.map((t) => (
                                <MenuItem key={t} value={t}>
                                    {t}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="Status"
                            select
                            value={form.status}
                            onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}
                            fullWidth
                        >
                            <MenuItem value="">--</MenuItem>
                            {STATUSES.map((s) => (
                                <MenuItem key={s} value={s}>
                                    {s}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="Description"
                            value={form.description}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, description: e.target.value }))
                            }
                            fullWidth
                            multiline
                            rows={3}
                        />
                        <TextField
                            label="Attachments (comma)"
                            value={form.attachments}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, attachments: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="ScheduledDate"
                            type="date"
                            InputLabelProps={{ shrink: true }}
                            value={form.scheduledDate}
                            onChange={(e) =>
                                setForm((s) => ({ ...s, scheduledDate: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="TimeSlot"
                            value={form.timeSlot}
                            onChange={(e) => setForm((s) => ({ ...s, timeSlot: e.target.value }))}
                            fullWidth
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateOpen(false)}>Hủy</Button>
                    <Button variant="contained" onClick={handleCreate}>
                        Tạo
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
