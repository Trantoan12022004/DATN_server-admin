import React, { useEffect, useMemo, useState } from "react";
import api from "../api/apiClient";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import Alert from "@mui/material/Alert";
import TextField from "@mui/material/TextField";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Chip from "@mui/material/Chip";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import VisibilityIcon from "@mui/icons-material/Visibility";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import MenuItem from "@mui/material/MenuItem";

type User = {
    id: number | string;
    fullName?: string;
    phone?: string;
    email?: string;
};
type UserBook = {
    id: number | string;
    fullName?: string;
    phone?: string;
    email?: string;
};

type Appointment = {
    id: number | string;
    userId?: number | string;
    userIdBook?: number | string;

    fullName?: string;
    phone?: string;
    scheduledDate?: string;
    timeSlot?: string;
    status?: string;
    reason?: string;
    address?: string;

    ownerRelation?: string;
    ownerRelationLabel?: string;

    userBook?: UserBook | null;

    service?: {
        id?: number | string;
        serviceName?: string;
    };

    medicalRecord?: {
        id?: number | string;
        medicalRecordName?: string;
        sid?: string;
        visitDate?: string;
        note?: string;
        labResults?: Array<{ id?: number | string; testName?: string; resultValue?: string }>;
        imagingResults?: Array<{ id?: number | string; imageUrls?: string[] }>;
    } | null;
};

type UserAppointments = {
    user: User;
    appointments: Appointment[];
    loaded: boolean;
};

function formatDateTime(dateValue?: string, timeSlot?: string) {
    if (!dateValue) return timeSlot || "";
    const date = new Date(dateValue);
    const dateText = Number.isNaN(date.getTime()) ? dateValue : date.toLocaleDateString("vi-VN");
    return timeSlot ? `${dateText} (${timeSlot})` : dateText;
}

export default function Appointment() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<UserAppointments[]>([]);
    const [nameFilter, setNameFilter] = useState("");
    const [phoneFilter, setPhoneFilter] = useState("");
    const [expanded, setExpanded] = useState<string | false>(false);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const usersRes = await api.get("/profile/users");
            const users: User[] = usersRes.data?.data || [];

            setData(
                users.map((user) => ({
                    user,
                    appointments: [],
                    loaded: false,
                })),
            );
            // Prefetch appointment counts (and appointments) so chips show correct numbers
            try {
                const promises = users.map(async (u) => {
                    try {
                        const res = await api.get(`/appointments?userId=${u.id}`);
                        const appts: Appointment[] = (res.data?.data || []).filter(
                            (appointment: Appointment) =>
                                String(appointment.userId) === String(u.id),
                        );
                        return { id: String(u.id), appointments: appts };
                    } catch (err) {
                        return { id: String(u.id), appointments: [] };
                    }
                });

                const results = await Promise.all(promises);
                setData((prev) =>
                    prev.map((item) => {
                        const found = results.find((r) => r.id === String(item.user.id));
                        return found
                            ? { ...item, appointments: found.appointments, loaded: true }
                            : item;
                    }),
                );
            } catch (err) {
                console.error("Failed to prefetch appointment counts", err);
            }
        } catch (err) {
            console.error(err);
            setError("Không tải được danh sách user / lịch khám");
        } finally {
            setLoading(false);
        }
    };

    const loadAppointmentsForUser = async (userId: number | string) => {
        const key = String(userId);
        setData((prev) =>
            prev.map((item) => (String(item.user.id) === key ? { ...item, loaded: true } : item)),
        );

        try {
            const res = await api.get(`/appointments?userId=${userId}`);
            const appointments: Appointment[] = (res.data?.data || []).filter(
                (appointment: Appointment) => String(appointment.userId) === key,
            );
            console.log("Fetched appointments for user", appointments);

            setData((prev) =>
                prev.map((item) =>
                    String(item.user.id) === key ? { ...item, appointments, loaded: true } : item,
                ),
            );
        } catch (err) {
            console.error("Failed to load appointments for user", userId, err);
            setData((prev) =>
                prev.map((item) =>
                    String(item.user.id) === key
                        ? { ...item, appointments: [], loaded: true }
                        : item,
                ),
            );
        }
    };

    // Appointment actions: view / edit / delete
    const [viewOpen, setViewOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [selected, setSelected] = useState<Appointment | null>(null);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [editSaving, setEditSaving] = useState(false);
    const [editForm, setEditForm] = useState<Partial<Appointment>>({});

    React.useEffect(() => {
        if (editOpen && selected) {
            setEditForm({
                fullName: selected.fullName,
                phone: selected.phone,
                scheduledDate: selected.scheduledDate
                    ? selected.scheduledDate.split("T")[0]
                    : selected.scheduledDate,
                timeSlot: selected.timeSlot,
                status: selected.status,
                reason: selected.reason,
                address: selected.address,
            });
        }
    }, [editOpen, selected]);

    const openView = (appt: Appointment) => {
        setSelected(appt);
        const found = data.find((d) => String(d.user.id) === String(appt.userId));
        setSelectedUser(found ? found.user : null);
        setViewOpen(true);
    };

    const openEdit = (appt: Appointment) => {
        setSelected(appt);
        const found = data.find((d) => String(d.user.id) === String(appt.userId));
        setSelectedUser(found ? found.user : null);
        setEditOpen(true);
    };

    const openDelete = (appt: Appointment) => {
        setSelected(appt);
        const found = data.find((d) => String(d.user.id) === String(appt.userId));
        setSelectedUser(found ? found.user : null);
        setDeleteOpen(true);
    };

    const handleEditSave = async (changes: Partial<Appointment>) => {
        if (!selected) return;
        setEditSaving(true);
        try {
            const payload: Record<string, unknown> = {};
            if (changes.status) payload.status = changes.status;
            if (changes.cancelReason !== undefined) payload.cancelReason = changes.cancelReason;
            if (changes.scheduledDate) payload.scheduledDate = changes.scheduledDate;
            if (changes.timeSlot) payload.timeSlot = changes.timeSlot;
            if (changes.address !== undefined) payload.address = changes.address;
            if (changes.reason !== undefined) payload.reason = changes.reason;

            const res = await api.patch(`/appointments/${selected.id}`, payload);
            const updated: Appointment = res.data?.data || { ...selected, ...changes };
            // update local state
            setData((prev) =>
                prev.map((item) => ({
                    ...item,
                    appointments: item.appointments.map((a) =>
                        String(a.id) === String(updated.id) ? updated : a,
                    ),
                })),
            );
            setEditOpen(false);
            setSelected(updated);
        } catch (err) {
            console.error("Failed to save appointment", err);
            // optionally show error
        } finally {
            setEditSaving(false);
        }
    };

    const handleDeleteConfirmed = async () => {
        if (!selected) return;
        alert("Chức năng xóa lịch khám chưa được hỗ trợ. Vui lòng đổi trạng thái sang CANCELED.");
        setDeleteOpen(false);
    };

    // Create appointment
    const [createOpen, setCreateOpen] = useState(false);
    const [createSaving, setCreateSaving] = useState(false);
    const [createForm, setCreateForm] = useState<Partial<Appointment>>({
        status: "PENDING",
    });

    // Create medical record
    const [medicalRecordOpen, setMedicalRecordOpen] = useState(false);
    const [medicalRecordSaving, setMedicalRecordSaving] = useState(false);
    const [medicalRecordForm, setMedicalRecordForm] = useState<{
        medicalRecordName: string;
        sid: string;
        visitDate?: string;
        note?: string;
        labResults?: Array<{
            testName: string;
            resultValue?: string;
            normalRange?: string;
            unit?: string;
        }>;
        imagingResults?: Array<{
            imageUrls?: string[];
            resultText?: string;
            conclusionText?: string;
        }>;
    }>({
        medicalRecordName: "",
        sid: "",
        labResults: [],
        imagingResults: [],
    });

    // View medical record
    const [viewMedicalRecordOpen, setViewMedicalRecordOpen] = useState(false);

    const openCreate = (user?: User) => {
        setCreateForm({
            userId: user?.id,
            fullName: user?.fullName,
            phone: user?.phone,
            status: "PENDING",
        });
        setCreateOpen(true);
    };

    const handleCreateSave = async () => {
        setCreateSaving(true);
        try {
            const payload: any = {
                userId: createForm.userId,
                fullName: createForm.fullName,
                phone: createForm.phone,
                scheduledDate: createForm.scheduledDate,
                timeSlot: createForm.timeSlot,
                address: createForm.address,
                reason: createForm.reason,
            };
            const res = await api.post(`/appointments`, payload);
            const created: Appointment = res.data?.data;
            if (!created) {
                // if backend returns no data, refetch
                await fetchData();
            } else {
                let inserted = false;
                setData((prev) =>
                    prev.map((item) => {
                        if (String(item.user.id) === String(created.userId)) {
                            inserted = true;
                            return {
                                ...item,
                                appointments: [created, ...item.appointments],
                                loaded: true,
                            };
                        }
                        return item;
                    }),
                );
                if (!inserted) {
                    // user not found in current list, refetch full data
                    await fetchData();
                }
            }
            setCreateOpen(false);
            setCreateForm({ status: "PENDING" });
        } catch (err) {
            console.error("Failed to create appointment", err);
        } finally {
            setCreateSaving(false);
        }
    };

    const generateSID = (appointment: Appointment): string => {
        // Format: NAME-DDMMYYYY-#XXXXXX (6 digits)
        const name = (appointment.fullName || "").split(" ").pop() || "PATIENT"; // Get last name or "PATIENT"
        const date = appointment.scheduledDate
            ? new Date(appointment.scheduledDate).toLocaleDateString("vi-VN", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
              })
            : "00000000";
        const dateFormatted = date.replace(/\//g, ""); // Remove slashes to get DDMMYYYY
        const id = String(appointment.id).padStart(6, "0");
        return `${name.toUpperCase()}-${dateFormatted}-#${id}`;
    };

    const openCreateMedicalRecord = (appt: Appointment) => {
        setSelected(appt);
        const generatedSID = generateSID(appt);
        setMedicalRecordForm({
            medicalRecordName: "",
            sid: generatedSID,
            visitDate: appt.scheduledDate ? appt.scheduledDate.split("T")[0] : undefined,
            note: "",
            labResults: [],
            imagingResults: [],
        });
        setMedicalRecordOpen(true);
    };

    const handleCreateMedicalRecord = async () => {
        if (!selected) return;
        if (!medicalRecordForm.medicalRecordName.trim() || !medicalRecordForm.sid.trim()) {
            alert("Vui lòng nhập tên kết quả khám và mã bệnh án");
            return;
        }
        if (selected.status !== "COMPLETED") {
            alert("Chỉ có thể tạo kết quả khám khi lịch khám đã hoàn thành (COMPLETED)");
            return;
        }

        setMedicalRecordSaving(true);
        try {
            const payload = {
                appointmentId: selected.id,
                medicalRecordName: medicalRecordForm.medicalRecordName.trim(),
                sid: medicalRecordForm.sid.trim(),
                visitDate: medicalRecordForm.visitDate,
                note: medicalRecordForm.note?.trim() || undefined,
                labResults:
                    medicalRecordForm.labResults?.filter((lab) => lab.testName.trim()) || [],
                imagingResults:
                    medicalRecordForm.imagingResults?.filter(
                        (img) => img.imageUrls?.length || img.resultText?.trim(),
                    ) || [],
            };
            const res = await api.post(`/profile/medical-records`, payload);
            const created = res.data?.data;
            if (created) {
                setData((prev) =>
                    prev.map((item) => ({
                        ...item,
                        appointments: item.appointments.map((a) =>
                            String(a.id) === String(selected.id)
                                ? { ...a, medicalRecord: created }
                                : a,
                        ),
                    })),
                );
                alert("Tạo kết quả khám thành công");
                setMedicalRecordOpen(false);
                setMedicalRecordForm({
                    medicalRecordName: "",
                    sid: "",
                    labResults: [],
                    imagingResults: [],
                });
            }
        } catch (err: any) {
            console.error("Failed to create medical record", err);
            alert(err?.response?.data?.message || "Lỗi tạo kết quả khám");
        } finally {
            setMedicalRecordSaving(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const filteredData = useMemo(() => {
        const nameQuery = nameFilter.trim().toLowerCase();
        const phoneQuery = phoneFilter.trim().toLowerCase();

        return data.filter(({ user }) => {
            const matchesName =
                !nameQuery || (user.fullName || "").toLowerCase().includes(nameQuery);
            const matchesPhone =
                !phoneQuery || (user.phone || "").toLowerCase().includes(phoneQuery);
            return matchesName && matchesPhone;
        });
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
                    <Typography variant="h4" gutterBottom>
                        Lịch khám theo user
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Dữ liệu lấy từ /api/profile/users và /api/appointments?userId=...
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                    <Button variant="outlined" onClick={() => openCreate()} disabled={loading}>
                        Tạo lịch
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
            ) : filteredData.length === 0 ? (
                <Alert severity="info">Không có user phù hợp với bộ lọc</Alert>
            ) : (
                <Stack spacing={1.5}>
                    {filteredData.map(({ user, appointments, loaded }) => (
                        <Accordion
                            key={String(user.id)}
                            expanded={expanded === String(user.id)}
                            onChange={(_, isExpanded) => {
                                const nextExpanded = isExpanded ? String(user.id) : false;
                                setExpanded(nextExpanded);
                                if (isExpanded && !loaded) {
                                    void loadAppointmentsForUser(user.id);
                                }
                            }}
                        >
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Box sx={{ width: "100%" }}>
                                    <Stack
                                        direction="row"
                                        justifyContent="space-between"
                                        alignItems="center"
                                        sx={{ pr: 2 }}
                                    >
                                        <Box>
                                            <Typography variant="subtitle1">
                                                {user.fullName || "Không có tên"}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                #{user.id} | {user.phone || "-"} |{" "}
                                                {user.email || "-"}
                                            </Typography>
                                        </Box>
                                        <Chip
                                            label={`${appointments.length} lịch khám`}
                                            size="small"
                                        />
                                    </Stack>
                                </Box>
                            </AccordionSummary>
                            <AccordionDetails>
                                {appointments.length === 0 ? (
                                    loaded ? (
                                        <Typography variant="body2" color="text.secondary">
                                            Chưa có lịch khám
                                        </Typography>
                                    ) : (
                                        <Stack direction="row" spacing={1} alignItems="center">
                                            <CircularProgress size={18} />
                                            <Typography variant="body2" color="text.secondary">
                                                Đang tải lịch khám...
                                            </Typography>
                                        </Stack>
                                    )
                                ) : (
                                    <TableContainer>
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>ID</TableCell>
                                                    <TableCell>Bệnh nhân</TableCell>
                                                    <TableCell>Dịch vụ</TableCell>
                                                    <TableCell>Thời gian</TableCell>
                                                    <TableCell>Trạng thái</TableCell>
                                                    <TableCell>Người đặt</TableCell>
                                                    <TableCell align="right">Thao tác</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {appointments.map((appointment) => (
                                                    <TableRow key={String(appointment.id)}>
                                                        <TableCell>{appointment.id}</TableCell>
                                                        <TableCell>
                                                            <Stack spacing={0.5}>
                                                                <span>
                                                                    {appointment.fullName || "-"}
                                                                </span>
                                                                <Typography
                                                                    variant="caption"
                                                                    color="text.secondary"
                                                                >
                                                                    {appointment.phone || ""}
                                                                </Typography>
                                                            </Stack>
                                                        </TableCell>
                                                        <TableCell>
                                                            {appointment.service?.serviceName ||
                                                                "-"}
                                                        </TableCell>
                                                        <TableCell>
                                                            {formatDateTime(
                                                                appointment.scheduledDate,
                                                                appointment.timeSlot,
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Chip
                                                                size="small"
                                                                label={appointment.status || "-"}
                                                                color={
                                                                    appointment.status ===
                                                                    "COMPLETED"
                                                                        ? "success"
                                                                        : appointment.status ===
                                                                            "CANCELED"
                                                                          ? "error"
                                                                          : appointment.status ===
                                                                              "CONFIRMED"
                                                                            ? "primary"
                                                                            : "default"
                                                                }
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <Stack spacing={0.25}>
                                                                <span>
                                                                    {appointment.userBook
                                                                        ?.fullName || "-"}
                                                                </span>
                                                                <Typography
                                                                    variant="caption"
                                                                    color="text.secondary"
                                                                >
                                                                    {appointment.userBook?.phone ||
                                                                        ""}
                                                                </Typography>
                                                            </Stack>
                                                        </TableCell>
                                                        <TableCell align="right">
                                                            <Stack
                                                                direction="row"
                                                                spacing={1}
                                                                justifyContent="flex-end"
                                                            >
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() =>
                                                                        openView(appointment)
                                                                    }
                                                                    title="Xem"
                                                                >
                                                                    <VisibilityIcon fontSize="small" />
                                                                </IconButton>
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() =>
                                                                        openEdit(appointment)
                                                                    }
                                                                    title="Sửa"
                                                                >
                                                                    <EditIcon fontSize="small" />
                                                                </IconButton>
                                                                {appointment.status ===
                                                                    "COMPLETED" && (
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => {
                                                                            if (
                                                                                appointment
                                                                                    .medicalRecord
                                                                                    ?.id
                                                                            ) {
                                                                                setSelected(
                                                                                    appointment,
                                                                                );
                                                                                setViewMedicalRecordOpen(
                                                                                    true,
                                                                                );
                                                                            } else {
                                                                                openCreateMedicalRecord(
                                                                                    appointment,
                                                                                );
                                                                            }
                                                                        }}
                                                                        title={
                                                                            appointment
                                                                                .medicalRecord?.id
                                                                                ? "Xem kết quả khám"
                                                                                : "Tạo kết quả khám"
                                                                        }
                                                                        color={
                                                                            appointment
                                                                                .medicalRecord?.id
                                                                                ? "info"
                                                                                : "success"
                                                                        }
                                                                    >
                                                                        <MedicalServicesIcon fontSize="small" />
                                                                    </IconButton>
                                                                )}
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
            {/* View Dialog */}
            <Dialog
                open={viewOpen}
                onClose={() => {
                    setViewOpen(false);
                    setSelectedUser(null);
                }}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Chi tiết lịch khám</DialogTitle>
                <DialogContent dividers>
                    {selected ? (
                        <Stack spacing={2} sx={{ mt: 1 }}>
                            {/* Thông tin cơ bản */}
                            <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                    Thông tin cơ bản
                                </Typography>
                                <Stack spacing={0.8}>
                                    <Typography variant="body2">
                                        <strong>ID:</strong> {selected.id}
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Trạng thái:</strong>{" "}
                                        <Chip
                                            label={selected.status || "-"}
                                            size="small"
                                            color={
                                                selected.status === "COMPLETED"
                                                    ? "success"
                                                    : selected.status === "CANCELED"
                                                      ? "error"
                                                      : selected.status === "CONFIRMED"
                                                        ? "primary"
                                                        : "default"
                                            }
                                            sx={{ ml: 1 }}
                                        />
                                    </Typography>
                                </Stack>
                            </Box>

                            {/* Thông tin bệnh nhân */}
                            <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                    Thông tin bệnh nhân
                                </Typography>
                                <Stack spacing={0.8}>
                                    <Typography variant="body2">
                                        <strong>Tên:</strong> {selected.fullName || "-"}
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Số điện thoại:</strong> {selected.phone || "-"}
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Địa chỉ:</strong> {selected.address || "-"}
                                    </Typography>
                                </Stack>
                            </Box>

                            {/* Thông tin dịch vụ & lịch khám */}
                            <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                    Thông tin lịch khám
                                </Typography>
                                <Stack spacing={0.8}>
                                    <Typography variant="body2">
                                        <strong>Dịch vụ:</strong>{" "}
                                        {selected.service?.serviceName || "-"}
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Ngày khám:</strong>{" "}
                                        {selected.scheduledDate
                                            ? new Date(selected.scheduledDate).toLocaleDateString(
                                                  "vi-VN",
                                              )
                                            : "-"}
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Giờ khám:</strong> {selected.timeSlot || "-"}
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Lý do khám:</strong> {selected.reason || "-"}
                                    </Typography>
                                </Stack>
                            </Box>

                            {/* Thông tin người đặt */}
                            <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                    Thông tin người đặt lịch
                                </Typography>
                                <Stack spacing={0.8}>
                                    {selected.userBook ? (
                                        <>
                                            <Typography variant="body2">
                                                <strong>Tên:</strong>{" "}
                                                {selected.userBook.fullName || "-"}
                                            </Typography>
                                            <Typography variant="body2">
                                                <strong>Số điện thoại:</strong>{" "}
                                                {selected.userBook.phone || "-"}
                                            </Typography>
                                            <Typography variant="body2">
                                                <strong>Email:</strong>{" "}
                                                {selected.userBook.email || "-"}
                                            </Typography>
                                        </>
                                    ) : (
                                        <Typography variant="body2" color="text.secondary">
                                            Chưa có thông tin
                                        </Typography>
                                    )}
                                </Stack>
                            </Box>

                            {/* Lý do hủy (nếu có) */}
                            {selected.status === "CANCELED" && selected.cancelReason && (
                                <Box sx={{ p: 1.5, bgcolor: "#ffebee", borderRadius: 1 }}>
                                    <Typography variant="body2">
                                        <strong>Ghi chú hủy:</strong> {selected.cancelReason}
                                    </Typography>
                                </Box>
                            )}
                        </Stack>
                    ) : (
                        <CircularProgress />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => {
                            setViewOpen(false);
                            setSelectedUser(null);
                        }}
                    >
                        Đóng
                    </Button>
                    <Button
                        onClick={() => {
                            setViewOpen(false);
                            openEdit(selected as Appointment);
                        }}
                        variant="contained"
                    >
                        Chỉnh sửa
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Edit Dialog */}
            <Dialog
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setSelectedUser(null);
                }}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Chỉnh sửa lịch khám</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="Tên bệnh nhân"
                            value={editForm.fullName || ""}
                            fullWidth
                            disabled
                            helperText="Không thể sửa tên qua API hiện tại"
                        />
                        <TextField
                            label="Số điện thoại"
                            value={editForm.phone || ""}
                            fullWidth
                            disabled
                        />
                        <TextField
                            label="Ngày"
                            type="date"
                            value={editForm.scheduledDate || ""}
                            onChange={(e) =>
                                setEditForm((s) => ({ ...s, scheduledDate: e.target.value }))
                            }
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <TextField
                            label="Khung giờ"
                            value={editForm.timeSlot || ""}
                            onChange={(e) =>
                                setEditForm((s) => ({ ...s, timeSlot: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Trạng thái"
                            select
                            value={editForm.status || "PENDING"}
                            onChange={(e) => setEditForm((s) => ({ ...s, status: e.target.value }))}
                            fullWidth
                        >
                            <MenuItem value="PENDING">PENDING</MenuItem>
                            <MenuItem value="CONFIRMED">CONFIRMED</MenuItem>
                            <MenuItem value="IN_PROGRESS">IN_PROGRESS</MenuItem>
                            <MenuItem value="COMPLETED">COMPLETED</MenuItem>
                            <MenuItem value="CANCELED">CANCELED</MenuItem>
                        </TextField>
                        {editForm.status === "CANCELED" && (
                            <TextField
                                label="Lý do hủy"
                                value={editForm.cancelReason || ""}
                                onChange={(e) =>
                                    setEditForm((s) => ({ ...s, cancelReason: e.target.value }))
                                }
                                fullWidth
                                multiline
                                rows={2}
                            />
                        )}
                        <TextField
                            label="Địa chỉ"
                            value={editForm.address || ""}
                            onChange={(e) =>
                                setEditForm((s) => ({ ...s, address: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Lý do"
                            value={editForm.reason || ""}
                            onChange={(e) => setEditForm((s) => ({ ...s, reason: e.target.value }))}
                            fullWidth
                            multiline
                            rows={3}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => {
                            setEditOpen(false);
                            setSelectedUser(null);
                        }}
                        disabled={editSaving}
                    >
                        Hủy
                    </Button>
                    <Button
                        onClick={() => void handleEditSave(editForm)}
                        variant="contained"
                        disabled={editSaving}
                    >
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation */}
            <Dialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setSelectedUser(null);
                }}
            >
                <DialogTitle>Xác nhận xóa</DialogTitle>
                <DialogContent>
                    <Typography>
                        Bạn có chắc muốn xóa lịch khám {selected ? `#${selected.id}` : ""} không?
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => {
                            setDeleteOpen(false);
                            setSelectedUser(null);
                        }}
                    >
                        Hủy
                    </Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={() => void handleDeleteConfirmed()}
                    >
                        Xóa
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Create Dialog */}
            <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Tạo lịch khám</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <TextField
                            label="Tên bệnh nhân"
                            value={createForm.fullName || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, fullName: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Số điện thoại"
                            value={createForm.phone || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, phone: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Ngày"
                            type="date"
                            value={createForm.scheduledDate || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, scheduledDate: e.target.value }))
                            }
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <TextField
                            label="Khung giờ"
                            value={createForm.timeSlot || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, timeSlot: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Trạng thái"
                            select
                            value={createForm.status || "PENDING"}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, status: e.target.value }))
                            }
                            fullWidth
                        >
                            <MenuItem value="PENDING">PENDING</MenuItem>
                            <MenuItem value="CONFIRMED">CONFIRMED</MenuItem>
                            <MenuItem value="IN_PROGRESS">IN_PROGRESS</MenuItem>
                            <MenuItem value="COMPLETED">COMPLETED</MenuItem>
                            <MenuItem value="CANCELED">CANCELED</MenuItem>
                        </TextField>
                        <TextField
                            label="Địa chỉ"
                            value={createForm.address || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, address: e.target.value }))
                            }
                            fullWidth
                        />
                        <TextField
                            label="Lý do"
                            value={createForm.reason || ""}
                            onChange={(e) =>
                                setCreateForm((s) => ({ ...s, reason: e.target.value }))
                            }
                            fullWidth
                            multiline
                            rows={3}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateOpen(false)} disabled={createSaving}>
                        Hủy
                    </Button>
                    <Button
                        onClick={() => void handleCreateSave()}
                        variant="contained"
                        disabled={createSaving}
                    >
                        Tạo
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Medical Record Dialog */}
            <Dialog
                open={medicalRecordOpen}
                onClose={() => setMedicalRecordOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Tạo kết quả khám</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        {selected && (
                            <>
                                <Typography variant="body2" color="text.secondary">
                                    <strong>Lịch khám:</strong> #{selected.id} - {selected.fullName}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    <strong>Ngày khám:</strong>{" "}
                                    {formatDateTime(selected.scheduledDate, selected.timeSlot)}
                                </Typography>
                            </>
                        )}
                        <TextField
                            label="Tên kết quả khám"
                            value={medicalRecordForm.medicalRecordName || ""}
                            onChange={(e) =>
                                setMedicalRecordForm((s) => ({
                                    ...s,
                                    medicalRecordName: e.target.value,
                                }))
                            }
                            fullWidth
                            required
                        />
                        <TextField
                            label="Mã bệnh án"
                            value={medicalRecordForm.sid || ""}
                            onChange={(e) =>
                                setMedicalRecordForm((s) => ({ ...s, sid: e.target.value }))
                            }
                            fullWidth
                            required
                            disabled
                            helperText="Tạo tự động từ tên-ngày khám-#ID"
                        />
                        <TextField
                            label="Ngày khám"
                            type="date"
                            value={medicalRecordForm.visitDate || ""}
                            onChange={(e) =>
                                setMedicalRecordForm((s) => ({
                                    ...s,
                                    visitDate: e.target.value,
                                }))
                            }
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <TextField
                            label="Ghi chú"
                            value={medicalRecordForm.note || ""}
                            onChange={(e) =>
                                setMedicalRecordForm((s) => ({ ...s, note: e.target.value }))
                            }
                            fullWidth
                            multiline
                            rows={3}
                        />

                        {/* Lab Results Section */}
                        <Box sx={{ pt: 2, borderTop: "1px solid #ddd" }}>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                sx={{ mb: 1 }}
                            >
                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                    Kết quả xét nghiệm
                                </Typography>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() =>
                                        setMedicalRecordForm((s) => ({
                                            ...s,
                                            labResults: [
                                                ...(s.labResults || []),
                                                {
                                                    testName: "",
                                                    resultValue: "",
                                                    normalRange: "",
                                                    unit: "",
                                                },
                                            ],
                                        }))
                                    }
                                >
                                    + Thêm xét nghiệm
                                </Button>
                            </Stack>
                            <Stack spacing={1.5}>
                                {medicalRecordForm.labResults?.map((lab, idx) => (
                                    <Paper key={idx} sx={{ p: 1.5, bgcolor: "grey.50" }}>
                                        <Stack spacing={1}>
                                            <TextField
                                                label="Tên xét nghiệm"
                                                size="small"
                                                value={lab.testName || ""}
                                                onChange={(e) => {
                                                    const updated = [
                                                        ...(medicalRecordForm.labResults || []),
                                                    ];
                                                    updated[idx] = {
                                                        ...lab,
                                                        testName: e.target.value,
                                                    };
                                                    setMedicalRecordForm((s) => ({
                                                        ...s,
                                                        labResults: updated,
                                                    }));
                                                }}
                                                fullWidth
                                            />
                                            <TextField
                                                label="Kết quả"
                                                size="small"
                                                value={lab.resultValue || ""}
                                                onChange={(e) => {
                                                    const updated = [
                                                        ...(medicalRecordForm.labResults || []),
                                                    ];
                                                    updated[idx] = {
                                                        ...lab,
                                                        resultValue: e.target.value,
                                                    };
                                                    setMedicalRecordForm((s) => ({
                                                        ...s,
                                                        labResults: updated,
                                                    }));
                                                }}
                                                fullWidth
                                            />
                                            <Stack direction="row" spacing={1}>
                                                <TextField
                                                    label="Phạm vi bình thường"
                                                    size="small"
                                                    value={lab.normalRange || ""}
                                                    onChange={(e) => {
                                                        const updated = [
                                                            ...(medicalRecordForm.labResults || []),
                                                        ];
                                                        updated[idx] = {
                                                            ...lab,
                                                            normalRange: e.target.value,
                                                        };
                                                        setMedicalRecordForm((s) => ({
                                                            ...s,
                                                            labResults: updated,
                                                        }));
                                                    }}
                                                    fullWidth
                                                />
                                                <TextField
                                                    label="Đơn vị"
                                                    size="small"
                                                    value={lab.unit || ""}
                                                    onChange={(e) => {
                                                        const updated = [
                                                            ...(medicalRecordForm.labResults || []),
                                                        ];
                                                        updated[idx] = {
                                                            ...lab,
                                                            unit: e.target.value,
                                                        };
                                                        setMedicalRecordForm((s) => ({
                                                            ...s,
                                                            labResults: updated,
                                                        }));
                                                    }}
                                                    style={{ maxWidth: 120 }}
                                                />
                                            </Stack>
                                            <Button
                                                size="small"
                                                color="error"
                                                onClick={() => {
                                                    const updated =
                                                        medicalRecordForm.labResults?.filter(
                                                            (_, i) => i !== idx,
                                                        );
                                                    setMedicalRecordForm((s) => ({
                                                        ...s,
                                                        labResults: updated,
                                                    }));
                                                }}
                                            >
                                                Xóa
                                            </Button>
                                        </Stack>
                                    </Paper>
                                ))}
                            </Stack>
                        </Box>

                        {/* Imaging Results Section */}
                        <Box sx={{ pt: 2, borderTop: "1px solid #ddd" }}>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                sx={{ mb: 1 }}
                            >
                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                    Kết quả hình ảnh
                                </Typography>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() =>
                                        setMedicalRecordForm((s) => ({
                                            ...s,
                                            imagingResults: [
                                                ...(s.imagingResults || []),
                                                {
                                                    imageUrls: [],
                                                    resultText: "",
                                                    conclusionText: "",
                                                },
                                            ],
                                        }))
                                    }
                                >
                                    + Thêm hình ảnh
                                </Button>
                            </Stack>
                            <Stack spacing={1.5}>
                                {medicalRecordForm.imagingResults?.map((img, idx) => (
                                    <Paper key={idx} sx={{ p: 1.5, bgcolor: "grey.50" }}>
                                        <Stack spacing={1}>
                                            <TextField
                                                label="URL hình ảnh (phân cách bằng dấu phẩy)"
                                                size="small"
                                                value={(img.imageUrls || []).join(", ")}
                                                onChange={(e) => {
                                                    const updated = [
                                                        ...(medicalRecordForm.imagingResults || []),
                                                    ];
                                                    const urls = e.target.value
                                                        .split(",")
                                                        .map((u) => u.trim())
                                                        .filter((u) => u);
                                                    updated[idx] = {
                                                        ...img,
                                                        imageUrls: urls,
                                                    };
                                                    setMedicalRecordForm((s) => ({
                                                        ...s,
                                                        imagingResults: updated,
                                                    }));
                                                }}
                                                fullWidth
                                                multiline
                                                rows={2}
                                            />
                                            <TextField
                                                label="Nội dung kết quả"
                                                size="small"
                                                value={img.resultText || ""}
                                                onChange={(e) => {
                                                    const updated = [
                                                        ...(medicalRecordForm.imagingResults || []),
                                                    ];
                                                    updated[idx] = {
                                                        ...img,
                                                        resultText: e.target.value,
                                                    };
                                                    setMedicalRecordForm((s) => ({
                                                        ...s,
                                                        imagingResults: updated,
                                                    }));
                                                }}
                                                fullWidth
                                                multiline
                                                rows={2}
                                            />
                                            <TextField
                                                label="Kết luận"
                                                size="small"
                                                value={img.conclusionText || ""}
                                                onChange={(e) => {
                                                    const updated = [
                                                        ...(medicalRecordForm.imagingResults || []),
                                                    ];
                                                    updated[idx] = {
                                                        ...img,
                                                        conclusionText: e.target.value,
                                                    };
                                                    setMedicalRecordForm((s) => ({
                                                        ...s,
                                                        imagingResults: updated,
                                                    }));
                                                }}
                                                fullWidth
                                                multiline
                                                rows={2}
                                            />
                                            <Button
                                                size="small"
                                                color="error"
                                                onClick={() => {
                                                    const updated =
                                                        medicalRecordForm.imagingResults?.filter(
                                                            (_, i) => i !== idx,
                                                        );
                                                    setMedicalRecordForm((s) => ({
                                                        ...s,
                                                        imagingResults: updated,
                                                    }));
                                                }}
                                            >
                                                Xóa
                                            </Button>
                                        </Stack>
                                    </Paper>
                                ))}
                            </Stack>
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setMedicalRecordOpen(false)}
                        disabled={medicalRecordSaving}
                    >
                        Hủy
                    </Button>
                    <Button
                        onClick={() => void handleCreateMedicalRecord()}
                        variant="contained"
                        disabled={medicalRecordSaving}
                    >
                        Tạo kết quả
                    </Button>
                </DialogActions>
            </Dialog>

            {/* View Medical Record Dialog */}
            <Dialog
                open={viewMedicalRecordOpen}
                onClose={() => setViewMedicalRecordOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Kết quả khám</DialogTitle>
                <DialogContent dividers>
                    {selected?.medicalRecord ? (
                        <Stack spacing={2} sx={{ mt: 1 }}>
                            <Typography>
                                <strong>Tên kết quả khám:</strong>{" "}
                                {selected.medicalRecord.medicalRecordName}
                            </Typography>
                            <Typography>
                                <strong>Mã bệnh án:</strong> {selected.medicalRecord.sid}
                            </Typography>
                            <Typography>
                                <strong>Ngày khám:</strong>{" "}
                                {selected.medicalRecord.visitDate
                                    ? new Date(selected.medicalRecord.visitDate).toLocaleDateString(
                                          "vi-VN",
                                      )
                                    : "-"}
                            </Typography>
                            <Typography>
                                <strong>Ghi chú:</strong> {selected.medicalRecord.note || "-"}
                            </Typography>

                            {selected.medicalRecord.labResults &&
                            selected.medicalRecord.labResults.length > 0 ? (
                                <Box>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                        <strong>Kết quả xét nghiệm:</strong>
                                    </Typography>
                                    <Stack spacing={1}>
                                        {selected.medicalRecord.labResults.map((lab) => (
                                            <Box
                                                key={lab.id}
                                                sx={{
                                                    p: 1,
                                                    border: "1px solid #ddd",
                                                    borderRadius: 1,
                                                }}
                                            >
                                                <Typography variant="body2">
                                                    <strong>{lab.testName}</strong>
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Kết quả: {lab.resultValue || "-"}{" "}
                                                    {lab.unit ? `(${lab.unit})` : ""}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Stack>
                                </Box>
                            ) : null}

                            {selected.medicalRecord.imagingResults &&
                            selected.medicalRecord.imagingResults.length > 0 ? (
                                <Box>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                        <strong>Kết quả hình ảnh:</strong>
                                    </Typography>
                                    <Stack spacing={1}>
                                        {selected.medicalRecord.imagingResults.map((img) => (
                                            <Box
                                                key={img.id}
                                                sx={{
                                                    p: 1,
                                                    border: "1px solid #ddd",
                                                    borderRadius: 1,
                                                }}
                                            >
                                                {img.imageUrls && img.imageUrls.length > 0 ? (
                                                    <Stack spacing={0.5}>
                                                        {img.imageUrls.map((url, idx) => (
                                                            <Typography
                                                                key={idx}
                                                                variant="caption"
                                                                color="primary"
                                                            >
                                                                🖼️ {url}
                                                            </Typography>
                                                        ))}
                                                    </Stack>
                                                ) : null}
                                                {img.resultText && (
                                                    <Typography variant="caption" display="block">
                                                        <strong>Nội dung:</strong> {img.resultText}
                                                    </Typography>
                                                )}
                                                {img.conclusionText && (
                                                    <Typography variant="caption" display="block">
                                                        <strong>Kết luận:</strong>{" "}
                                                        {img.conclusionText}
                                                    </Typography>
                                                )}
                                            </Box>
                                        ))}
                                    </Stack>
                                </Box>
                            ) : null}
                        </Stack>
                    ) : (
                        <Typography>Không có dữ liệu kết quả khám</Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewMedicalRecordOpen(false)}>Đóng</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
