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
    OutlinedInput,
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
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import api from "../api/apiClient";

interface Service {
    id: number;
    serviceName: string;
}

interface Doctor {
    id: number;
    fullName: string;
    phone: string;
    email?: string;
    specialization: string;
    doctorServices?: Array<{ service: Service }>;
}

interface CreateDoctorData {
    fullName: string;
    phone: string;
    password: string;
    email: string;
    specialization: string;
}

export default function DoctorManagement() {
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Dialogs
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [assignDialogOpen, setAssignDialogOpen] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [selectedServices, setSelectedServices] = useState<number[]>([]);

    // Form
    const [formData, setFormData] = useState<CreateDoctorData>({
        fullName: "",
        phone: "",
        password: "",
        email: "",
        specialization: "",
    });

    useEffect(() => {
        fetchDoctors();
        fetchServices();
    }, []);

    const fetchDoctors = async () => {
        setLoading(true);
        try {
            const res = await api.get("/doctors");
            setDoctors(res.data?.data || []);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tải danh sách bác sĩ");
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

    const handleCreateDoctor = async () => {
        setError(null);
        setSuccess(null);
        if (
            !formData.fullName ||
            !formData.phone ||
            !formData.password ||
            !formData.specialization
        ) {
            setError("Vui lòng điền đầy đủ thông tin");
            return;
        }

        try {
            await api.post("/doctors", formData);
            setSuccess("Tạo bác sĩ thành công");
            setFormData({ fullName: "", phone: "", password: "", email: "", specialization: "" });
            setCreateDialogOpen(false);
            fetchDoctors();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tạo bác sĩ");
        }
    };

    const handleAssignServices = async () => {
        if (!selectedDoctor) return;

        setError(null);
        setSuccess(null);
        try {
            await api.patch(`/doctors/${selectedDoctor.id}/services`, {
                serviceIds: selectedServices,
            });
            setSuccess("Cập nhật dịch vụ thành công");
            setAssignDialogOpen(false);
            setSelectedServices([]);
            fetchDoctors();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi cập nhật dịch vụ");
        }
    };

    const openAssignDialog = (doctor: Doctor) => {
        setSelectedDoctor(doctor);
        const currentServiceIds = doctor.doctorServices?.map((ds) => ds.service.id) || [];
        setSelectedServices(currentServiceIds);
        setAssignDialogOpen(true);
    };

    return (
        <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
                <h2>Quản lý Bác sĩ</h2>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => setCreateDialogOpen(true)}
                >
                    Thêm Bác sĩ
                </Button>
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

            {loading ? (
                <Box display="flex" justifyContent="center">
                    <CircularProgress />
                </Box>
            ) : (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                <TableCell>Tên Bác sĩ</TableCell>
                                <TableCell>Số điện thoại</TableCell>
                                <TableCell>Email</TableCell>
                                <TableCell>Chuyên khoa</TableCell>
                                <TableCell>Dịch vụ</TableCell>
                                <TableCell>Hành động</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {doctors.map((doctor) => (
                                <TableRow key={doctor.id}>
                                    <TableCell>{doctor.fullName}</TableCell>
                                    <TableCell>{doctor.phone}</TableCell>
                                    <TableCell>{doctor.email || "-"}</TableCell>
                                    <TableCell>{doctor.specialization}</TableCell>
                                    <TableCell>
                                        {doctor.doctorServices?.length || 0} dịch vụ
                                    </TableCell>
                                    <TableCell>
                                        <Stack direction="row" gap={1}>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                startIcon={<EditIcon />}
                                                onClick={() => openAssignDialog(doctor)}
                                            >
                                                Gán DV
                                            </Button>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* Create Doctor Dialog */}
            <Dialog
                open={createDialogOpen}
                onClose={() => setCreateDialogOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Thêm Bác sĩ</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <Stack spacing={2}>
                        <TextField
                            fullWidth
                            label="Tên Bác sĩ"
                            value={formData.fullName}
                            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        />
                        <TextField
                            fullWidth
                            label="Số điện thoại"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                        <TextField
                            fullWidth
                            label="Mật khẩu"
                            type="password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        />
                        <TextField
                            fullWidth
                            label="Email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                        <TextField
                            fullWidth
                            label="Chuyên khoa"
                            value={formData.specialization}
                            onChange={(e) =>
                                setFormData({ ...formData, specialization: e.target.value })
                            }
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateDialogOpen(false)}>Hủy</Button>
                    <Button variant="contained" onClick={handleCreateDoctor}>
                        Tạo
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Assign Services Dialog */}
            <Dialog
                open={assignDialogOpen}
                onClose={() => setAssignDialogOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Gán Dịch vụ cho {selectedDoctor?.fullName}</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <FormControl fullWidth>
                        <InputLabel>Chọn Dịch vụ</InputLabel>
                        <Select
                            multiple
                            value={selectedServices}
                            onChange={(e) =>
                                setSelectedServices(
                                    typeof e.target.value === "string" ? [] : e.target.value,
                                )
                            }
                            label="Chọn Dịch vụ"
                        >
                            {services.map((service) => (
                                <MenuItem key={service.id} value={service.id}>
                                    {service.serviceName}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAssignDialogOpen(false)}>Hủy</Button>
                    <Button variant="contained" onClick={handleAssignServices}>
                        Cập nhật
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
