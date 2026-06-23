import React, { useEffect, useState } from "react";
import {
    Box,
    Button,
    Card,
    CardContent,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    TextField,
    CircularProgress,
    Alert,
    Chip,
    Typography,
} from "@mui/material";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import api from "../api/apiClient";
import { getTodayDateVN } from "../utils/date";
import {
    formatAppointmentStatus,
    formatClinicQueueStatus,
} from "../utils/statusLabels";

interface Service {
    id: number;
    serviceName: string;
}

interface Doctor {
    id: number;
    fullName: string;
    specialization: string;
}

interface Appointment {
    id: number;
    fullName: string;
    phone: string;
    reason: string;
    timeSlot: string;
    status: string;
    queueStatus?: string | null;
    queuePosition: number | null;
    appointmentOrder: number | null;
    doctorId?: number | null;
    doctor?: Doctor;
    service?: Service;
    medicalRecord?: { id: number; status: string } | null;
}

function getAppointmentChipColor(status: string) {
    switch (status) {
        case "CONFIRMED":
            return "primary" as const;
        case "IN_PROGRESS":
            return "warning" as const;
        case "COMPLETED":
            return "success" as const;
        case "CANCELED":
            return "error" as const;
        default:
            return "default" as const;
    }
}

function getQueueChipColor(queueStatus?: string | null) {
    switch (queueStatus) {
        case "PENDING":
            return "info" as const;
        case "CONFIRMED":
            return "success" as const;
        case "IN_PROGRESS":
            return "warning" as const;
        case "COMPLETED":
            return "success" as const;
        case "CANCELED":
            return "error" as const;
        default:
            return "default" as const;
    }
}

interface RowActionProps {
    appointment: Appointment;
    onAssign: (appointment: Appointment) => void;
}

function PendingRow({
    appointment,
    onConfirm,
    onAssign,
}: RowActionProps & { onConfirm: (id: number) => void }) {
    return (
        <TableRow>
            <TableCell>{appointment.fullName}</TableCell>
            <TableCell>{appointment.phone}</TableCell>
            <TableCell>{appointment.reason}</TableCell>
            <TableCell>{appointment.timeSlot}</TableCell>
            <TableCell>
                <Chip
                    label={formatAppointmentStatus(appointment.status)}
                    size="small"
                    color={getAppointmentChipColor(appointment.status)}
                />
            </TableCell>
            <TableCell>{appointment.doctor?.fullName || "-"}</TableCell>
            <TableCell>{appointment.service?.serviceName || "-"}</TableCell>
            <TableCell>
                <Stack direction="row" spacing={1}>
                    <Button
                        size="small"
                        variant="contained"
                        startIcon={<CheckCircleIcon />}
                        onClick={() => onConfirm(appointment.id)}
                    >
                        Xác nhận
                    </Button>
                    <Button size="small" variant="outlined" onClick={() => onAssign(appointment)}>
                        Gán BS
                    </Button>
                </Stack>
            </TableCell>
        </TableRow>
    );
}

function ConfirmedRow({
    appointment,
    onReceiveIntoClinic,
    onAssign,
}: RowActionProps & { onReceiveIntoClinic: (id: number) => void }) {
    return (
        <TableRow>
            <TableCell>{appointment.fullName}</TableCell>
            <TableCell>{appointment.phone}</TableCell>
            <TableCell>{appointment.reason}</TableCell>
            <TableCell>{appointment.timeSlot}</TableCell>
            <TableCell>
                <Chip
                    label={formatAppointmentStatus(appointment.status)}
                    size="small"
                    color={getAppointmentChipColor(appointment.status)}
                />
            </TableCell>
            <TableCell>{appointment.doctor?.fullName || "-"}</TableCell>
            <TableCell>{appointment.service?.serviceName || "-"}</TableCell>
            <TableCell>
                <Stack direction="row" spacing={1}>
                    <Button
                        size="small"
                        variant="contained"
                        startIcon={<PlayArrowIcon />}
                        onClick={() => onReceiveIntoClinic(appointment.id)}
                        disabled={!appointment.doctorId}
                    >
                        Tiếp nhận
                    </Button>
                    <Button size="small" variant="outlined" onClick={() => onAssign(appointment)}>
                        Gán BS
                    </Button>
                </Stack>
            </TableCell>
        </TableRow>
    );
}

function ClinicQueueRow({
    appointment,
    displayPosition,
    onNoShow,
}: {
    appointment: Appointment;
    displayPosition: number;
    onNoShow: (id: number) => void;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: appointment.id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        backgroundColor: isDragging ? "#f0f0f0" : "transparent",
    };

    return (
        <TableRow ref={setNodeRef} style={style}>
            <TableCell align="center">
                <Box
                    sx={{ cursor: "grab", fontWeight: "bold", touchAction: "none" }}
                    {...attributes}
                    {...listeners}
                >
                    ☰
                </Box>
            </TableCell>
            <TableCell align="center" sx={{ fontWeight: "bold" }}>
                {displayPosition}
            </TableCell>
            <TableCell>{appointment.fullName}</TableCell>
            <TableCell>{appointment.phone}</TableCell>
            <TableCell>{appointment.reason}</TableCell>
            <TableCell>{appointment.timeSlot}</TableCell>
            <TableCell>
                <Chip
                    label={formatAppointmentStatus(appointment.status)}
                    size="small"
                    color={getAppointmentChipColor(appointment.status)}
                />
            </TableCell>
            <TableCell>
                <Chip
                    label={formatClinicQueueStatus(appointment.queueStatus)}
                    size="small"
                    color={getQueueChipColor(appointment.queueStatus)}
                    variant="outlined"
                />
            </TableCell>
            <TableCell>{appointment.doctor?.fullName || "-"}</TableCell>
            <TableCell>{appointment.service?.serviceName || "-"}</TableCell>
            <TableCell>
                {appointment.queueStatus === "CONFIRMED" && (
                    <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        startIcon={<PersonOffIcon />}
                        onClick={() => onNoShow(appointment.id)}
                    >
                        Không thấy BN
                    </Button>
                )}
            </TableCell>
        </TableRow>
    );
}

export default function AppointmentQueue() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [originalAppointments, setOriginalAppointments] = useState<Appointment[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [selectedDate, setSelectedDate] = useState(getTodayDateVN);
    const [selectedService, setSelectedService] = useState<number | "">("");

    const [assignDialogOpen, setAssignDialogOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [selectedDoctor, setSelectedDoctor] = useState<number | "">("");

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    useEffect(() => {
        fetchServices();
        fetchDoctors();
    }, []);

    useEffect(() => {
        fetchAppointments();
    }, [selectedDate, selectedService]);

    const fetchAppointments = async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({
                date: selectedDate,
                ...(selectedService && { serviceId: selectedService.toString() }),
            });
            const res = await api.get(`/appointments/admin/queue?${params}`);
            const data = res.data?.data?.queue || [];
            setAppointments(data);
            setOriginalAppointments(data);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tải hàng chờ");
        } finally {
            setLoading(false);
        }
    };

    const fetchServices = async () => {
        try {
            const res = await api.get("/services");
            setServices(res.data?.data || []);
        } catch (err) {
            console.error("Lỗi tải dịch vụ:", err);
        }
    };

    const fetchDoctors = async () => {
        try {
            const res = await api.get("/doctors");
            setDoctors(res.data?.data || []);
        } catch (err) {
            console.error("Lỗi tải danh sách bác sĩ:", err);
        }
    };

    const pendingAppointments = appointments.filter((a) => a.status === "PENDING");
    const confirmedAppointments = appointments.filter((a) => a.status === "CONFIRMED");
    const clinicQueueAppointments = appointments.filter((a) => a.status === "IN_PROGRESS");

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = clinicQueueAppointments.findIndex((a) => a.id === active.id);
        const newIndex = clinicQueueAppointments.findIndex((a) => a.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return;

        const reordered = arrayMove(clinicQueueAppointments, oldIndex, newIndex).map((a, index) => ({
            ...a,
            queuePosition: index + 1,
            appointmentOrder: index + 1,
        }));

        const others = appointments.filter((a) => a.status !== "IN_PROGRESS");
        setAppointments([...others, ...reordered]);

        try {
            await Promise.all(
                reordered.map((a) =>
                    api.patch(`/appointments/${a.id}/queue-order`, {
                        queuePosition: a.queuePosition,
                        appointmentOrder: a.appointmentOrder,
                    }),
                ),
            );
            setOriginalAppointments([...others, ...reordered]);
            setSuccess("Cập nhật vị trí thành công");
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi cập nhật vị trí");
            setAppointments(originalAppointments);
        }
    };

    const handleAssignDoctor = async () => {
        if (!selectedAppointment || !selectedDoctor) {
            setError("Vui lòng chọn bác sĩ");
            return;
        }

        try {
            await api.patch(`/appointments/${selectedAppointment.id}/assign-doctor`, {
                doctorId: selectedDoctor,
            });
            setSuccess("Gán bác sĩ thành công");
            setAssignDialogOpen(false);
            setSelectedDoctor("");
            fetchAppointments();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi gán bác sĩ");
        }
    };

    const handleConfirm = async (appointmentId: number) => {
        try {
            await api.patch(`/appointments/${appointmentId}/confirm`);
            setSuccess("Xác nhận lịch khám thành công");
            fetchAppointments();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi xác nhận lịch khám");
        }
    };

    const handleReceiveIntoClinic = async (appointmentId: number) => {
        try {
            await api.patch(`/appointments/${appointmentId}/receive-into-clinic`);
            setSuccess("Đã đưa bệnh nhân vào hàng phòng khám");
            fetchAppointments();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tiếp nhận vào hàng phòng khám");
        }
    };

    const handleNoShow = async (appointmentId: number) => {
        try {
            await api.patch(`/appointments/${appointmentId}/clinic-queue/no-show`);
            setSuccess("Đã đưa bệnh nhân về hàng chờ (không thấy vào phòng)");
            fetchAppointments();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi cập nhật trạng thái bệnh nhân");
        }
    };

    const openAssignDialog = (appointment: Appointment) => {
        setSelectedAppointment(appointment);
        setSelectedDoctor(appointment.doctorId || "");
        setAssignDialogOpen(true);
    };

    return (
        <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
                <h2>Danh sách Khám (Hàng chờ)</h2>
            </Stack>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}
            {success && (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
                    {success}
                </Alert>
            )}

            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Stack direction="row" spacing={2}>
                        <TextField
                            label="Ngày"
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            sx={{ width: 200 }}
                        />
                        <FormControl sx={{ width: 250 }}>
                            <InputLabel>Dịch vụ</InputLabel>
                            <Select
                                value={selectedService}
                                onChange={(e) => setSelectedService(e.target.value as number | "")}
                                label="Dịch vụ"
                            >
                                <MenuItem value="">Tất cả</MenuItem>
                                {services.map((service) => (
                                    <MenuItem key={service.id} value={service.id}>
                                        {service.serviceName}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Stack>
                </CardContent>
            </Card>

            {loading ? (
                <Box display="flex" justifyContent="center">
                    <CircularProgress />
                </Box>
            ) : appointments.length === 0 ? (
                <Alert severity="info">Không có cuộc hẹn nào</Alert>
            ) : (
                <Stack spacing={3}>
                    {pendingAppointments.length > 0 && (
                        <Box>
                            <Typography variant="h6" mb={1}>
                                Chờ xác nhận ({pendingAppointments.length})
                            </Typography>
                            <TableContainer component={Paper}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                            <TableCell>Tên khách</TableCell>
                                            <TableCell>SĐT</TableCell>
                                            <TableCell>Lý do</TableCell>
                                            <TableCell>Giờ</TableCell>
                                            <TableCell>Trạng thái lịch</TableCell>
                                            <TableCell>Bác sĩ</TableCell>
                                            <TableCell>Dịch vụ</TableCell>
                                            <TableCell width={200}>Hành động</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {pendingAppointments.map((appointment) => (
                                            <PendingRow
                                                key={appointment.id}
                                                appointment={appointment}
                                                onConfirm={handleConfirm}
                                                onAssign={openAssignDialog}
                                            />
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Box>
                    )}

                    {confirmedAppointments.length > 0 && (
                        <Box>
                            <Typography variant="h6" mb={1}>
                                Đã xác nhận - chưa vào hàng phòng khám ({confirmedAppointments.length})
                            </Typography>
                            <TableContainer component={Paper}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                            <TableCell>Tên khách</TableCell>
                                            <TableCell>SĐT</TableCell>
                                            <TableCell>Lý do</TableCell>
                                            <TableCell>Giờ</TableCell>
                                            <TableCell>Trạng thái lịch</TableCell>
                                            <TableCell>Bác sĩ</TableCell>
                                            <TableCell>Dịch vụ</TableCell>
                                            <TableCell width={200}>Hành động</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {confirmedAppointments.map((appointment) => (
                                            <ConfirmedRow
                                                key={appointment.id}
                                                appointment={appointment}
                                                onReceiveIntoClinic={handleReceiveIntoClinic}
                                                onAssign={openAssignDialog}
                                            />
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Box>
                    )}

                    {clinicQueueAppointments.length > 0 ? (
                        <Box>
                            <Typography variant="h6" mb={1}>
                                Hàng phòng khám ({clinicQueueAppointments.length})
                            </Typography>
                            <DndContext
                                sensors={sensors}
                                collisionDetection={closestCenter}
                                onDragEnd={handleDragEnd}
                            >
                                <TableContainer component={Paper}>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                                <TableCell align="center" width={40}>
                                                    Kéo
                                                </TableCell>
                                                <TableCell align="center" width={60}>
                                                    Số
                                                </TableCell>
                                                <TableCell>Tên khách</TableCell>
                                                <TableCell>SĐT</TableCell>
                                                <TableCell>Lý do</TableCell>
                                                <TableCell>Giờ</TableCell>
                                                <TableCell>Trạng thái lịch</TableCell>
                                                <TableCell>Trạng thái phòng khám</TableCell>
                                                <TableCell>Bác sĩ</TableCell>
                                                <TableCell>Dịch vụ</TableCell>
                                                <TableCell width={160}>Hành động</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            <SortableContext
                                                items={clinicQueueAppointments.map((a) => a.id)}
                                                strategy={verticalListSortingStrategy}
                                            >
                                                {clinicQueueAppointments.map((appointment, index) => (
                                                    <ClinicQueueRow
                                                        key={appointment.id}
                                                        appointment={appointment}
                                                        displayPosition={
                                                            appointment.queuePosition ?? index + 1
                                                        }
                                                        onNoShow={handleNoShow}
                                                    />
                                                ))}
                                            </SortableContext>
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </DndContext>
                        </Box>
                    ) : (
                        pendingAppointments.length === 0 &&
                        confirmedAppointments.length === 0 && (
                            <Alert severity="info">Chưa có bệnh nhân trong hàng phòng khám</Alert>
                        )
                    )}
                </Stack>
            )}

            <Dialog
                open={assignDialogOpen}
                onClose={() => setAssignDialogOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Gán Bác sĩ cho {selectedAppointment?.fullName}</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <FormControl fullWidth>
                        <InputLabel>Chọn Bác sĩ</InputLabel>
                        <Select
                            value={selectedDoctor}
                            onChange={(e) => setSelectedDoctor(e.target.value as number | "")}
                            label="Chọn Bác sĩ"
                        >
                            <MenuItem value="">-</MenuItem>
                            {doctors.map((doctor) => (
                                <MenuItem key={doctor.id} value={doctor.id}>
                                    {doctor.fullName} ({doctor.specialization})
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAssignDialogOpen(false)}>Hủy</Button>
                    <Button variant="contained" onClick={handleAssignDoctor}>
                        Gán
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
