import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Box,
    Button,
    Card,
    CardContent,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    CircularProgress,
    Alert,
    Chip,
    Typography,
    Grid,
} from "@mui/material";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PersonIcon from "@mui/icons-material/Person";
import PhoneIcon from "@mui/icons-material/Phone";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import NoteAddIcon from "@mui/icons-material/NoteAdd";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import api from "../api/apiClient";
import { getTodayDateVN } from "../utils/date";
import { formatClinicQueueStatus } from "../utils/statusLabels";

interface Service {
    id: number;
    serviceName: string;
}

interface Appointment {
    id: number;
    fullName: string;
    phone: string;
    reason: string;
    timeSlot: string;
    status: string;
    queueStatus?: string | null;
    queuePosition?: number | null;
    appointmentOrder?: number | null;
    service?: Service;
    medicalRecord?: { id: number; status: string } | null;
}

interface Doctor {
    id: number;
    fullName: string;
    specialization?: string;
}

function isQueuePending(appointment: Appointment) {
    return appointment.queueStatus === "PENDING";
}

function isQueueConfirmed(appointment: Appointment) {
    return appointment.queueStatus === "CONFIRMED";
}

function isQueueExamining(appointment: Appointment) {
    return appointment.queueStatus === "IN_PROGRESS";
}

function getQueueChipColor(queueStatus?: string | null) {
    switch (queueStatus) {
        case "PENDING":
            return "primary" as const;
        case "CONFIRMED":
            return "info" as const;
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

export default function DoctorDashboard() {
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [doctor, setDoctor] = useState<Doctor | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const today = getTodayDateVN();

    useEffect(() => {
        fetchDoctorInfo();
        fetchTodaySchedule();
        const interval = setInterval(fetchTodaySchedule, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchDoctorInfo = () => {
        try {
            const user = localStorage.getItem("adminUser");
            if (user) {
                setDoctor(JSON.parse(user));
            }
        } catch (err) {
            console.error("Lỗi tải thông tin bác sĩ:", err);
        }
    };

    const fetchTodaySchedule = async () => {
        setLoading(true);
        setError(null);
        try {
            const user = JSON.parse(localStorage.getItem("adminUser") || "{}");
            const doctorId = user.id;
            const res = await api.get(`/doctors/${doctorId}/schedule?date=${today}`);
            setAppointments(res.data?.data?.appointments || []);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tải lịch khám");
        } finally {
            setLoading(false);
        }
    };

    const handleQueueReceive = async (appointmentId: number) => {
        try {
            await api.patch(`/appointments/${appointmentId}/clinic-queue/receive`);
            setSuccess("Tiếp nhận bệnh nhân thành công");
            fetchTodaySchedule();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tiếp nhận bệnh nhân");
        }
    };

    const handleNoShow = async (appointmentId: number) => {
        try {
            await api.patch(`/appointments/${appointmentId}/clinic-queue/no-show`);
            setSuccess("Đã đưa bệnh nhân về hàng chờ (không thấy vào phòng)");
            fetchTodaySchedule();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi cập nhật trạng thái bệnh nhân");
        }
    };

    const handleStartMedicalRecord = async (appointmentId: number) => {
        try {
            await api.post(`/medical-records/${appointmentId}/start`);
            setSuccess("Bắt đầu tạo bệnh án thành công");
            navigate(`/doctor/medical-record-form/${appointmentId}`);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tạo bệnh án");
        }
    };

    const handleViewRecord = (appointmentId: number) => {
        navigate(`/doctor/medical-record-form/${appointmentId}`);
    };

    const waitingRoomCount = appointments.filter(isQueuePending).length;
    const readyForExamCount = appointments.filter(isQueueConfirmed).length;
    const examiningCount = appointments.filter(isQueueExamining).length;

    return (
        <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
                <h2>Lịch Khám Hôm nay</h2>
            </Stack>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}
            {success && (
                <Alert severity="success" sx={{ mb: 2 }}>
                    {success}
                </Alert>
            )}

            {doctor && (
                <Card sx={{ mb: 3, backgroundColor: "#e3f2fd" }}>
                    <CardContent>
                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <PersonIcon />
                                    <Box>
                                        <Typography variant="body2" color="textSecondary">
                                            Bác sĩ
                                        </Typography>
                                        <Typography variant="body1" fontWeight="bold">
                                            {doctor.fullName}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <AccessTimeIcon />
                                    <Box>
                                        <Typography variant="body2" color="textSecondary">
                                            Ngày
                                        </Typography>
                                        <Typography variant="body1" fontWeight="bold">
                                            {today}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <Typography variant="body2" color="textSecondary">
                                    {doctor.specialization || "-"}
                                </Typography>
                            </Grid>
                        </Grid>
                    </CardContent>
                </Card>
            )}

            <Grid container spacing={2} mb={3}>
                <Grid item xs={12} sm={6} md={4}>
                    <Card>
                        <CardContent sx={{ textAlign: "center" }}>
                            <Typography color="textSecondary" gutterBottom>
                                Chờ vào phòng
                            </Typography>
                            <Typography variant="h4" sx={{ color: "#1976d2", fontWeight: "bold" }}>
                                {waitingRoomCount}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                    <Card>
                        <CardContent sx={{ textAlign: "center" }}>
                            <Typography color="textSecondary" gutterBottom>
                                Vào khám
                            </Typography>
                            <Typography variant="h4" sx={{ color: "#0288d1", fontWeight: "bold" }}>
                                {readyForExamCount}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                    <Card>
                        <CardContent sx={{ textAlign: "center" }}>
                            <Typography color="textSecondary" gutterBottom>
                                Đang khám
                            </Typography>
                            <Typography variant="h4" sx={{ color: "#ff9800", fontWeight: "bold" }}>
                                {examiningCount}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {loading ? (
                <Box display="flex" justifyContent="center">
                    <CircularProgress />
                </Box>
            ) : appointments.length === 0 ? (
                <Alert severity="info">Hôm nay không có bệnh nhân trong quy trình khám</Alert>
            ) : (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                <TableCell align="center">Số</TableCell>
                                <TableCell>Giờ</TableCell>
                                <TableCell>Tên Bệnh nhân</TableCell>
                                <TableCell>SĐT</TableCell>
                                <TableCell>Dịch vụ</TableCell>
                                <TableCell>Lý do</TableCell>
                                <TableCell>Trạng thái phòng khám</TableCell>
                                <TableCell>Hành động</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {appointments.map((appointment) => (
                                <TableRow
                                    key={appointment.id}
                                    sx={{
                                        backgroundColor: isQueueExamining(appointment)
                                            ? "#fff3e0"
                                            : isQueueConfirmed(appointment)
                                              ? "#e1f5fe"
                                              : isQueuePending(appointment)
                                                ? "#e3f2fd"
                                                : "transparent",
                                    }}
                                >
                                    <TableCell align="center" sx={{ fontWeight: "bold" }}>
                                        {appointment.queuePosition ??
                                            appointment.appointmentOrder ??
                                            "-"}
                                    </TableCell>
                                    <TableCell>
                                        <Stack direction="row" spacing={0.5} alignItems="center">
                                            <AccessTimeIcon fontSize="small" color="action" />
                                            {appointment.timeSlot}
                                        </Stack>
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: "bold" }}>
                                        {appointment.fullName}
                                    </TableCell>
                                    <TableCell>
                                        <Stack direction="row" spacing={0.5} alignItems="center">
                                            <PhoneIcon fontSize="small" color="action" />
                                            {appointment.phone}
                                        </Stack>
                                    </TableCell>
                                    <TableCell>{appointment.service?.serviceName || "-"}</TableCell>
                                    <TableCell>{appointment.reason}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={formatClinicQueueStatus(appointment.queueStatus)}
                                            color={getQueueChipColor(appointment.queueStatus)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Stack direction="row" spacing={1}>
                                            {isQueuePending(appointment) && (
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    startIcon={<PlayArrowIcon />}
                                                    onClick={() =>
                                                        handleQueueReceive(appointment.id)
                                                    }
                                                >
                                                    Tiếp nhận
                                                </Button>
                                            )}
                                            {isQueueConfirmed(appointment) && (
                                                <>
                                                    <Button
                                                        size="small"
                                                        variant="contained"
                                                        color="secondary"
                                                        startIcon={<NoteAddIcon />}
                                                        onClick={() =>
                                                            handleStartMedicalRecord(appointment.id)
                                                        }
                                                    >
                                                        Tạo bệnh án
                                                    </Button>
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        color="warning"
                                                        startIcon={<PersonOffIcon />}
                                                        onClick={() => handleNoShow(appointment.id)}
                                                    >
                                                        Không thấy BN
                                                    </Button>
                                                </>
                                            )}
                                            {isQueueExamining(appointment) && (
                                                <Button
                                                    size="small"
                                                    variant="outlined"
                                                    onClick={() => handleViewRecord(appointment.id)}
                                                >
                                                    Xem Bệnh án
                                                </Button>
                                            )}
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </Box>
    );
}
