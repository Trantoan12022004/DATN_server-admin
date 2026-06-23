import React, { useEffect, useMemo, useState } from "react";
import api from "../api/apiClient";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Chip from "@mui/material/Chip";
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

function formatDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString("vi-VN");
}

export default function MedicalHistory() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [data, setData] = useState([]); // { user, records: [], loaded }
    const [nameFilter, setNameFilter] = useState("");
    const [phoneFilter, setPhoneFilter] = useState("");
    const [expanded, setExpanded] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const usersRes = await api.get("/profile/users");
            const users = usersRes.data?.data || [];
            setData(users.map((u) => ({ user: u, records: [], loaded: false })));
            // prefetch counts
            const promises = users.map(async (u) => {
                try {
                    const res = await api.get(`/profile/medical-records?userId=${u.id}`);
                    return { id: String(u.id), records: res.data?.data || [] };
                } catch (e) {
                    return { id: String(u.id), records: [] };
                }
            });
            const results = await Promise.all(promises);
            setData((prev) =>
                prev.map((item) => {
                    const found = results.find((r) => r.id === String(item.user.id));
                    return found ? { ...item, records: found.records, loaded: true } : item;
                }),
            );
        } catch (e) {
            console.error(e);
            setError("Không tải được danh sách người dùng / hồ sơ");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const loadRecordsForUser = async (userId) => {
        const key = String(userId);
        setData((prev) =>
            prev.map((item) => (String(item.user.id) === key ? { ...item, loaded: true } : item)),
        );
        try {
            const res = await api.get(`/profile/medical-records?userId=${userId}`);
            const records = res.data?.data || [];
            setData((prev) =>
                prev.map((item) =>
                    String(item.user.id) === key ? { ...item, records, loaded: true } : item,
                ),
            );
        } catch (e) {
            console.error(e);
            setData((prev) =>
                prev.map((item) =>
                    String(item.user.id) === key ? { ...item, records: [], loaded: true } : item,
                ),
            );
        }
    };

    // actions
    const [viewOpen, setViewOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [createOpen, setCreateOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [selected, setSelected] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [createForm, setCreateForm] = useState({});

    const openView = (r) => {
        setSelected(null);
        setViewOpen(true);
        // fetch full detail with results
        (async () => {
            try {
                const res = await api.get(`/profile/medical-records/${r.id}`);
                setSelected(res.data?.data || r);
            } catch (e) {
                console.error("Failed to load medical record detail", e);
                setSelected(r);
            }
        })();
    };
    const openEdit = (r) => {
        setSelected(null);
        setEditOpen(true);
        (async () => {
            try {
                const res = await api.get(`/profile/medical-records/${r.id}`);
                const full = res.data?.data || r;
                setSelected(full);
                setEditForm({
                    medicalRecordName: full.medicalRecordName,
                    appointmentId: full.appointment?.id || full.appointmentId || "",
                    visitDate: full.visitDate ? full.visitDate.split("T")[0] : "",
                    note: full.note,
                    labResults: Array.isArray(full.labResults)
                        ? full.labResults.map((l) => ({
                              testName: l.testName || "",
                              resultValue: l.resultValue || "",
                              normalRange: l.normalRange || "",
                              unit: l.unit || "",
                          }))
                        : [],
                    imagingResults: Array.isArray(full.imagingResults)
                        ? full.imagingResults.map((img) => ({
                              imageUrlsStr: Array.isArray(img.imageUrls)
                                  ? img.imageUrls.join(",")
                                  : "",
                              resultText: img.resultText || "",
                              conclusionText: img.conclusionText || "",
                          }))
                        : [],
                });
            } catch (e) {
                console.error("Failed to load medical record detail for edit", e);
                // fallback to minimal data
                setSelected(r);
                setEditForm({
                    medicalRecordName: r.medicalRecordName,
                    appointmentId: r.appointment?.id || r.appointmentId || "",
                    visitDate: r.visitDate ? r.visitDate.split("T")[0] : "",
                    note: r.note,
                    labResults: [],
                    imagingResults: [],
                });
            }
        })();
    };
    const openCreate = (user) => {
        setCreateForm({
            userId: user?.id,
            appointmentId: "",
            sid: "",
            medicalRecordName: "",
            visitDate: "",
            note: "",
            labResults: [],
            imagingResults: [],
        });
        setCreateOpen(true);
    };
    const openDelete = (r) => {
        setSelected(r);
        setDeleteOpen(true);
    };

    const handleCreate = async () => {
        if (
            !createForm.userId ||
            !createForm.appointmentId ||
            !createForm.medicalRecordName?.trim() ||
            !createForm.sid?.trim()
        ) {
            alert("Vui lòng chọn user, appointmentId, tên hồ sơ và mã SID");
            return;
        }
        try {
            const payload = { ...createForm };
            // convert imagingResults imageUrlsStr -> imageUrls array
            if (Array.isArray(createForm.imagingResults)) {
                payload.imagingResults = createForm.imagingResults.map((ir) => ({
                    imageUrls: String(ir.imageUrlsStr || "")
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    resultText: ir.resultText,
                    conclusionText: ir.conclusionText,
                }));
            }
            if (Array.isArray(createForm.labResults)) {
                payload.labResults = createForm.labResults.map((l) => ({
                    testName: l.testName,
                    resultValue: l.resultValue,
                    normalRange: l.normalRange,
                    unit: l.unit,
                }));
            }

            const res = await api.post("/profile/medical-records", payload);
            const created = res.data?.data;
            if (created) {
                setData((prev) =>
                    prev.map((item) =>
                        String(item.user.id) === String(created.userId)
                            ? { ...item, records: [created, ...item.records], loaded: true }
                            : item,
                    ),
                );
            } else {
                await fetchData();
            }
            setCreateOpen(false);
        } catch (e) {
            console.error(e);
            alert(e?.response?.data?.message || "Lỗi tạo hồ sơ");
        }
    };

    const handleEdit = async () => {
        if (!selected) return;
        try {
            const { appointmentId, ...rest } = editForm;
            const payload = { ...rest };
            if (Array.isArray(editForm.imagingResults)) {
                payload.imagingResults = editForm.imagingResults.map((ir) => ({
                    imageUrls: String(ir.imageUrlsStr || "")
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    resultText: ir.resultText,
                    conclusionText: ir.conclusionText,
                }));
            }
            if (Array.isArray(editForm.labResults)) {
                payload.labResults = editForm.labResults.map((l) => ({
                    testName: l.testName,
                    resultValue: l.resultValue,
                    normalRange: l.normalRange,
                    unit: l.unit,
                }));
            }

            const res = await api.patch(`/profile/medical-records/${selected.id}`, payload);
            const updated = res.data?.data;
            setData((prev) =>
                prev.map((item) => ({
                    ...item,
                    records: item.records.map((r) =>
                        String(r.id) === String(updated.id) ? updated : r,
                    ),
                })),
            );
            setEditOpen(false);
        } catch (e) {
            console.error(e);
            alert(e?.response?.data?.message || "Lỗi lưu");
        }
    };

    const handleDelete = async () => {
        if (!selected) return;
        try {
            await api.delete(`/profile/medical-records/${selected.id}`);
            setData((prev) =>
                prev.map((item) => ({
                    ...item,
                    records: item.records.filter((r) => String(r.id) !== String(selected.id)),
                })),
            );
            setDeleteOpen(false);
        } catch (e) {
            console.error(e);
            alert("Lỗi xóa");
        }
    };

    const filtered = useMemo(() => {
        const nq = nameFilter.trim().toLowerCase();
        const pq = phoneFilter.trim().toLowerCase();
        return data.filter(
            ({ user }) =>
                (!nq || (user.fullName || "").toLowerCase().includes(nq)) &&
                (!pq || (user.phone || "").toLowerCase().includes(pq)),
        );
    }, [data, nameFilter, phoneFilter]);

    return (
        <Box>
            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2 }}
            >
                <Box>
                    <Typography variant="h4">Kết quả khám theo user</Typography>
                    <Typography variant="body2" color="text.secondary">
                        Hồ sơ legacy — cần appointment COMPLETED. Luồng bác sĩ dùng Phê duyệt Bệnh án.
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                    <Button variant="outlined" onClick={() => openCreate()}>
                        Tạo hồ sơ
                    </Button>
                    <Button variant="contained" onClick={fetchData} disabled={loading}>
                        Tải lại
                    </Button>
                </Stack>
            </Stack>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                        label="Lọc theo tên user"
                        value={nameFilter}
                        onChange={(e) => setNameFilter(e.target.value)}
                        fullWidth
                    />
                    <TextField
                        label="Lọc theo số điện thoại"
                        value={phoneFilter}
                        onChange={(e) => setPhoneFilter(e.target.value)}
                        fullWidth
                    />
                </Stack>
            </Paper>

            {loading ? (
                <CircularProgress />
            ) : error ? (
                <Alert severity="error">{error}</Alert>
            ) : filtered.length === 0 ? (
                <Alert severity="info">Không có user phù hợp</Alert>
            ) : (
                <Stack spacing={1.5}>
                    {filtered.map(({ user, records, loaded }) => (
                        <Accordion
                            key={String(user.id)}
                            expanded={expanded === String(user.id)}
                            onChange={(_, isExpanded) => {
                                setExpanded(isExpanded ? String(user.id) : false);
                                if (isExpanded && !loaded) loadRecordsForUser(user.id);
                            }}
                        >
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    alignItems="center"
                                    sx={{ width: "100%" }}
                                >
                                    <Box>
                                        <Typography variant="subtitle1">
                                            {user.fullName || "Không có tên"}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            #{user.id} | {user.phone || "-"} | {user.email || "-"}
                                        </Typography>
                                    </Box>
                                    <Chip label={`${records.length} hồ sơ`} size="small" />
                                </Stack>
                            </AccordionSummary>
                            <AccordionDetails>
                                {records.length === 0 ? (
                                    loaded ? (
                                        <Typography color="text.secondary">
                                            Chưa có hồ sơ
                                        </Typography>
                                    ) : (
                                        <Stack direction="row" spacing={1} alignItems="center">
                                            <CircularProgress size={18} />
                                            <Typography color="text.secondary">
                                                Đang tải...
                                            </Typography>
                                        </Stack>
                                    )
                                ) : (
                                    <TableContainer>
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>ID</TableCell>
                                                    <TableCell>Tên</TableCell>
                                                    <TableCell>SID</TableCell>
                                                    <TableCell>Ngày</TableCell>
                                                    <TableCell>Appointment</TableCell>
                                                    <TableCell align="right">Thao tác</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {records.map((r) => (
                                                    <TableRow key={String(r.id)}>
                                                        <TableCell>{r.id}</TableCell>
                                                        <TableCell>{r.medicalRecordName}</TableCell>
                                                        <TableCell>{r.sid}</TableCell>
                                                        <TableCell>
                                                            {formatDate(r.visitDate)}
                                                        </TableCell>
                                                        <TableCell>
                                                            {r.appointment?.id
                                                                ? `#${r.appointment.id}`
                                                                : "-"}
                                                        </TableCell>
                                                        <TableCell align="right">
                                                            <Stack
                                                                direction="row"
                                                                spacing={1}
                                                                justifyContent="flex-end"
                                                            >
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => openView(r)}
                                                                    title="Xem"
                                                                >
                                                                    <VisibilityIcon fontSize="small" />
                                                                </IconButton>
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => openEdit(r)}
                                                                    title="Sửa"
                                                                >
                                                                    <EditIcon fontSize="small" />
                                                                </IconButton>
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => openDelete(r)}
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
                            </AccordionDetails>
                        </Accordion>
                    ))}
                </Stack>
            )}

            {/* View dialog */}
            <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>Chi tiết hồ sơ</DialogTitle>
                <DialogContent dividers>
                    {selected ? (
                        <Stack spacing={1}>
                            <Typography>
                                <strong>ID:</strong> {selected.id}
                            </Typography>
                            <Typography>
                                <strong>Tên:</strong> {selected.medicalRecordName}
                            </Typography>
                            <Typography>
                                <strong>SID:</strong> {selected.sid}
                            </Typography>
                            <Typography>
                                <strong>Ngày:</strong> {formatDate(selected.visitDate)}
                            </Typography>
                            <Typography>
                                <strong>Ghi chú:</strong> {selected.note || "-"}
                            </Typography>
                            <Typography>
                                <strong>Lab Results:</strong>
                            </Typography>
                            {Array.isArray(selected.labResults) &&
                            selected.labResults.length > 0 ? (
                                selected.labResults.map((l) => (
                                    <Paper key={l.id} sx={{ p: 1, mb: 1 }}>
                                        <Stack spacing={0.5}>
                                            <Typography sx={{ fontWeight: 600 }}>
                                                {l.testName}
                                            </Typography>
                                            <Typography>
                                                <strong>Value:</strong> {l.resultValue ?? "-"}{" "}
                                                {l.unit ? ` ${l.unit}` : ""}
                                            </Typography>
                                            {l.normalRange ? (
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    {`Normal range: ${l.normalRange}`}
                                                </Typography>
                                            ) : null}
                                            {l.createdAt ? (
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    {`Created: ${new Date(l.createdAt).toLocaleString()}`}
                                                </Typography>
                                            ) : null}
                                        </Stack>
                                    </Paper>
                                ))
                            ) : (
                                <Typography color="text.secondary" sx={{ fontStyle: "italic" }}>
                                    Không có
                                </Typography>
                            )}
                            <Typography>
                                <strong>Imaging Results:</strong>
                            </Typography>
                            {Array.isArray(selected.imagingResults) &&
                            selected.imagingResults.length > 0 ? (
                                selected.imagingResults.map((img) => (
                                    <Paper key={img.id} sx={{ p: 1, mb: 1 }}>
                                        <Stack spacing={1}>
                                            {Array.isArray(img.imageUrls) &&
                                            img.imageUrls.length > 0 ? (
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        gap: 1,
                                                        flexWrap: "wrap",
                                                    }}
                                                >
                                                    {img.imageUrls.map((src, i) => (
                                                        <a
                                                            key={i}
                                                            href={src}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                        >
                                                            <img
                                                                src={src}
                                                                alt={`imaging-${img.id}-${i}`}
                                                                style={{
                                                                    width: 120,
                                                                    height: 90,
                                                                    objectFit: "cover",
                                                                    borderRadius: 4,
                                                                }}
                                                            />
                                                        </a>
                                                    ))}
                                                </Box>
                                            ) : null}

                                            {img.resultText ? (
                                                <Typography>
                                                    <strong>Result:</strong> {img.resultText}
                                                </Typography>
                                            ) : null}
                                            {img.conclusionText ? (
                                                <Typography>
                                                    <strong>Conclusion:</strong>{" "}
                                                    {img.conclusionText}
                                                </Typography>
                                            ) : null}
                                            {!(
                                                Array.isArray(img.imageUrls) &&
                                                img.imageUrls.length > 0
                                            ) &&
                                            !img.resultText &&
                                            !img.conclusionText ? (
                                                <Typography
                                                    color="text.secondary"
                                                    sx={{ fontStyle: "italic" }}
                                                >
                                                    Không có
                                                </Typography>
                                            ) : null}
                                        </Stack>
                                    </Paper>
                                ))
                            ) : (
                                <Typography color="text.secondary" sx={{ fontStyle: "italic" }}>
                                    Không có
                                </Typography>
                            )}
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
                            setEditForm({
                                medicalRecordName: selected.medicalRecordName,
                                appointmentId:
                                    selected.appointment?.id || selected.appointmentId || "",
                                visitDate: selected.visitDate
                                    ? selected.visitDate.split("T")[0]
                                    : "",
                                note: selected.note,
                            });
                        }}
                    >
                        Chỉnh sửa
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete confirmation dialog */}
            <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Xác nhận xóa</DialogTitle>
                <DialogContent dividers>
                    <Typography>
                        Bạn có chắc muốn xóa hồ sơ{" "}
                        {selected ? `#${selected.id} - ${selected.medicalRecordName || ""}` : ""}?
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteOpen(false)}>Hủy</Button>
                    <Button color="error" variant="contained" onClick={() => handleDelete()}>
                        Xóa
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Edit dialog */}
            <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Chỉnh sửa hồ sơ</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="Tên hồ sơ"
                            value={editForm.medicalRecordName || ""}
                            onChange={(e) =>
                                setEditForm((s) => ({ ...s, medicalRecordName: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="AppointmentId"
                            value={editForm.appointmentId || ""}
                            onChange={(e) =>
                                setEditForm((s) => ({ ...s, appointmentId: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Ngày"
                            type="date"
                            value={editForm.visitDate || ""}
                            onChange={(e) =>
                                setEditForm((s) => ({ ...s, visitDate: e.target.value }))
                            }
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <TextField
                            label="Ghi chú"
                            value={editForm.note || ""}
                            onChange={(e) => setEditForm((s) => ({ ...s, note: e.target.value }))}
                            fullWidth
                            multiline
                            rows={3}
                        />
                        {/* Lab results editor */}
                        <Typography variant="subtitle2">Lab Results</Typography>
                        {(editForm.labResults || []).map((l, idx) => (
                            <Paper key={idx} sx={{ p: 1, mb: 1 }}>
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <TextField
                                        label="Test"
                                        value={l.testName || ""}
                                        onChange={(e) =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    testName: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ flex: 2 }}
                                    />
                                    <TextField
                                        label="Value"
                                        value={l.resultValue || ""}
                                        onChange={(e) =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    resultValue: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ flex: 1 }}
                                    />
                                    <TextField
                                        label="Range"
                                        value={l.normalRange || ""}
                                        onChange={(e) =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    normalRange: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ flex: 1 }}
                                    />
                                    <TextField
                                        label="Unit"
                                        value={l.unit || ""}
                                        onChange={(e) =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    unit: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ width: 120 }}
                                    />
                                    <Button
                                        color="error"
                                        onClick={() =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults.splice(idx, 1);
                                                return copy;
                                            })
                                        }
                                    >
                                        Xóa
                                    </Button>
                                </Stack>
                            </Paper>
                        ))}
                        <Button
                            onClick={() =>
                                setEditForm((s) => {
                                    const copy = { ...s };
                                    copy.labResults = copy.labResults || [];
                                    copy.labResults.push({
                                        testName: "",
                                        resultValue: "",
                                        normalRange: "",
                                        unit: "",
                                    });
                                    return copy;
                                })
                            }
                        >
                            Thêm lab result
                        </Button>

                        {/* Imaging results editor */}
                        <Typography variant="subtitle2">Imaging Results</Typography>
                        {(editForm.imagingResults || []).map((img, idx) => (
                            <Paper key={idx} sx={{ p: 1, mb: 1 }}>
                                <Stack spacing={1}>
                                    <TextField
                                        label="Image URLs (comma separated)"
                                        value={img.imageUrlsStr || ""}
                                        onChange={(e) =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults[idx] = {
                                                    ...copy.imagingResults[idx],
                                                    imageUrlsStr: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        fullWidth
                                    />
                                    <TextField
                                        label="Result Text"
                                        value={img.resultText || ""}
                                        onChange={(e) =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults[idx] = {
                                                    ...copy.imagingResults[idx],
                                                    resultText: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        fullWidth
                                    />
                                    <TextField
                                        label="Conclusion"
                                        value={img.conclusionText || ""}
                                        onChange={(e) =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults[idx] = {
                                                    ...copy.imagingResults[idx],
                                                    conclusionText: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        fullWidth
                                    />
                                    <Button
                                        color="error"
                                        onClick={() =>
                                            setEditForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults.splice(idx, 1);
                                                return copy;
                                            })
                                        }
                                    >
                                        Xóa
                                    </Button>
                                </Stack>
                            </Paper>
                        ))}
                        <Button
                            onClick={() =>
                                setEditForm((s) => {
                                    const copy = { ...s };
                                    copy.imagingResults = copy.imagingResults || [];
                                    copy.imagingResults.push({
                                        imageUrlsStr: "",
                                        resultText: "",
                                        conclusionText: "",
                                    });
                                    return copy;
                                })
                            }
                        >
                            Thêm imaging result
                        </Button>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditOpen(false)}>Hủy</Button>
                    <Button variant="contained" onClick={() => handleEdit()}>
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Create dialog */}
            <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Tạo hồ sơ</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="UserId"
                            value={createForm.userId || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, userId: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="AppointmentId"
                            value={createForm.appointmentId || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, appointmentId: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="SID"
                            value={createForm.sid || ""}
                            onChange={(e) => setCreateForm((s) => ({ ...s, sid: e.target.value }))}
                            fullWidth
                        />
                        <TextField
                            label="Tên hồ sơ"
                            value={createForm.medicalRecordName || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, medicalRecordName: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Ngày"
                            type="date"
                            value={createForm.visitDate || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, visitDate: e.target.value }))
                            }
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <TextField
                            label="Ghi chú"
                            value={createForm.note || ""}
                            onChange={(e) => setCreateForm((s) => ({ ...s, note: e.target.value }))}
                            fullWidth
                            multiline
                            rows={3}
                        />
                        <Typography variant="subtitle2">Lab Results</Typography>
                        {(createForm.labResults || []).map((l, idx) => (
                            <Paper key={idx} sx={{ p: 1, mb: 1 }}>
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <TextField
                                        label="Test"
                                        value={l.testName || ""}
                                        onChange={(e) =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    testName: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ flex: 2 }}
                                    />
                                    <TextField
                                        label="Value"
                                        value={l.resultValue || ""}
                                        onChange={(e) =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    resultValue: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ flex: 1 }}
                                    />
                                    <TextField
                                        label="Range"
                                        value={l.normalRange || ""}
                                        onChange={(e) =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    normalRange: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ flex: 1 }}
                                    />
                                    <TextField
                                        label="Unit"
                                        value={l.unit || ""}
                                        onChange={(e) =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults[idx] = {
                                                    ...copy.labResults[idx],
                                                    unit: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        sx={{ width: 120 }}
                                    />
                                    <Button
                                        color="error"
                                        onClick={() =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.labResults = copy.labResults || [];
                                                copy.labResults.splice(idx, 1);
                                                return copy;
                                            })
                                        }
                                    >
                                        Xóa
                                    </Button>
                                </Stack>
                            </Paper>
                        ))}
                        <Button
                            onClick={() =>
                                setCreateForm((s) => {
                                    const copy = { ...s };
                                    copy.labResults = copy.labResults || [];
                                    copy.labResults.push({
                                        testName: "",
                                        resultValue: "",
                                        normalRange: "",
                                        unit: "",
                                    });
                                    return copy;
                                })
                            }
                        >
                            Thêm lab result
                        </Button>

                        <Typography variant="subtitle2">Imaging Results</Typography>
                        {(createForm.imagingResults || []).map((img, idx) => (
                            <Paper key={idx} sx={{ p: 1, mb: 1 }}>
                                <Stack spacing={1}>
                                    <TextField
                                        label="Image URLs (comma separated)"
                                        value={img.imageUrlsStr || ""}
                                        onChange={(e) =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults[idx] = {
                                                    ...copy.imagingResults[idx],
                                                    imageUrlsStr: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        fullWidth
                                    />
                                    <TextField
                                        label="Result Text"
                                        value={img.resultText || ""}
                                        onChange={(e) =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults[idx] = {
                                                    ...copy.imagingResults[idx],
                                                    resultText: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        fullWidth
                                    />
                                    <TextField
                                        label="Conclusion"
                                        value={img.conclusionText || ""}
                                        onChange={(e) =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults[idx] = {
                                                    ...copy.imagingResults[idx],
                                                    conclusionText: e.target.value,
                                                };
                                                return copy;
                                            })
                                        }
                                        fullWidth
                                    />
                                    <Button
                                        color="error"
                                        onClick={() =>
                                            setCreateForm((s) => {
                                                const copy = { ...s };
                                                copy.imagingResults = copy.imagingResults || [];
                                                copy.imagingResults.splice(idx, 1);
                                                return copy;
                                            })
                                        }
                                    >
                                        Xóa
                                    </Button>
                                </Stack>
                            </Paper>
                        ))}
                        <Button
                            onClick={() =>
                                setCreateForm((s) => {
                                    const copy = { ...s };
                                    copy.imagingResults = copy.imagingResults || [];
                                    copy.imagingResults.push({
                                        imageUrlsStr: "",
                                        resultText: "",
                                        conclusionText: "",
                                    });
                                    return copy;
                                })
                            }
                        >
                            Thêm imaging result
                        </Button>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateOpen(false)}>Hủy</Button>
                    <Button variant="contained" onClick={() => handleCreate()}>
                        Tạo
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
