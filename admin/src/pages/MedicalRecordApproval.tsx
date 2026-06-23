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
    Divider,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import VisibilityIcon from "@mui/icons-material/Visibility";
import api from "../api/apiClient";
import { formatMedicalRecordStatus } from "../utils/statusLabels";

interface Doctor {
    id: number;
    fullName: string;
    specialization: string;
}

interface User {
    id: number;
    fullName: string;
    phone: string;
}

interface LabResult {
    id: number;
    testName: string;
    resultValue: string;
    normalRange: string;
}

interface ImagingResult {
    id: number;
    imageUrls?: string[];
    resultText?: string | null;
    conclusionText?: string | null;
}

function getImagingLabel(img: ImagingResult) {
    const rawText = img.resultText || "";
    const colonIndex = rawText.indexOf(": ");
    if (colonIndex > 0) return rawText.slice(0, colonIndex);
    return img.conclusionText || "Hình ảnh";
}

function getImagingDescription(img: ImagingResult) {
    const rawText = img.resultText || "";
    const colonIndex = rawText.indexOf(": ");
    if (colonIndex > 0) return rawText.slice(colonIndex + 2);
    return rawText || "-";
}

interface TreatmentPlan {
    id: number;
    title: string;
    treatmentGoal: string;
    instructions: string[];
    followUpDate?: string;
}

interface Prescription {
    id: number;
    prescribedBy: string;
    medicines: Array<{ medicineName: string; usage: string; quantity: number }>;
    generalAdvice: string;
}

interface MedicalRecord {
    id: number;
    medicalRecordName: string;
    symptoms: string[];
    clinicalNote: string;
    conclusion: string;
    status: string;
    approvalNote?: string;
    labResults: LabResult[];
    imagingResults: ImagingResult[];
    treatmentPlan?: TreatmentPlan;
    prescription?: Prescription;
    doctor?: Doctor | null;
    user?: User | null;
    appointment?: {
        id: number;
        timeSlot: string;
        service?: { serviceName: string } | null;
    } | null;
}

export default function MedicalRecordApproval() {
    const [records, setRecords] = useState<MedicalRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Dialog
    const [viewDialogOpen, setViewDialogOpen] = useState(false);
    const [approveDialogOpen, setApproveDialogOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
    const [approvalAction, setApprovalAction] = useState<"APPROVED" | "REJECTED" | null>(null);
    const [approvalNote, setApprovalNote] = useState("");
    const [detailLoading, setDetailLoading] = useState(false);

    useEffect(() => {
        fetchRecords();
    }, []);

    const fetchRecords = async () => {
        setLoading(true);
        setError(null);
        try {
            // Get all medical records and filter pending ones
            const res = await api.get("/medical-records");
            const allRecords = res.data?.data || [];
            const pendingRecords = allRecords.filter(
                (r: MedicalRecord) => r.status === "PENDING_APPROVAL",
            );
            setRecords(pendingRecords);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tải danh sách bệnh án");
        } finally {
            setLoading(false);
        }
    };

    const handleViewRecord = async (record: MedicalRecord) => {
        setViewDialogOpen(true);
        setDetailLoading(true);
        setSelectedRecord(record);
        try {
            const res = await api.get(`/medical-records/${record.id}`);
            setSelectedRecord(res.data?.data || record);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi tải chi tiết bệnh án");
        } finally {
            setDetailLoading(false);
        }
    };

    const handleApprovalClick = (record: MedicalRecord, action: "APPROVED" | "REJECTED") => {
        setSelectedRecord(record);
        setApprovalAction(action);
        setApprovalNote("");
        setApproveDialogOpen(true);
    };

    const handleSubmitApproval = async () => {
        if (!selectedRecord || !approvalAction) return;

        setError(null);
        try {
            await api.patch(`/medical-records/${selectedRecord.id}/approve`, {
                approvalStatus: approvalAction,
                approvalNote: approvalNote || undefined,
            });
            setSuccess(
                `${approvalAction === "APPROVED" ? "Phê duyệt" : "Từ chối"} bệnh án thành công`,
            );
            setApproveDialogOpen(false);
            setSelectedRecord(null);
            setApprovalAction(null);
            fetchRecords();
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi phê duyệt bệnh án");
        }
    };

    return (
        <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
                <h2>Phê duyệt Bệnh án</h2>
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
            ) : records.length === 0 ? (
                <Alert severity="info">Không có bệnh án chờ phê duyệt</Alert>
            ) : (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                <TableCell>Tên Bệnh án</TableCell>
                                <TableCell>Bệnh nhân</TableCell>
                                <TableCell>Bác sĩ</TableCell>
                                <TableCell>Ngày khám</TableCell>
                                <TableCell>Dịch vụ</TableCell>
                                <TableCell>Trạng thái</TableCell>
                                <TableCell>Hành động</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {records.map((record) => (
                                <TableRow key={record.id}>
                                    <TableCell>{record.medicalRecordName}</TableCell>
                                    <TableCell>
                                        <Box>
                                            <Typography variant="body2" fontWeight="bold">
                                                {record.user?.fullName || "-"}
                                            </Typography>
                                            <Typography variant="caption">
                                                {record.user?.phone || "-"}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        <Box>
                                            <Typography variant="body2" fontWeight="bold">
                                                {record.doctor?.fullName || "-"}
                                            </Typography>
                                            <Typography variant="caption">
                                                {record.doctor?.specialization || "-"}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell>{record.appointment?.timeSlot || "-"}</TableCell>
                                    <TableCell>
                                        {record.appointment?.service?.serviceName || "-"}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={formatMedicalRecordStatus(record.status)}
                                            color="warning"
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Stack direction="row" spacing={1}>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                startIcon={<VisibilityIcon />}
                                                onClick={() => handleViewRecord(record)}
                                            >
                                                Xem
                                            </Button>
                                            <Button
                                                size="small"
                                                variant="contained"
                                                color="success"
                                                startIcon={<CheckCircleIcon />}
                                                onClick={() =>
                                                    handleApprovalClick(record, "APPROVED")
                                                }
                                            >
                                                Phê duyệt
                                            </Button>
                                            <Button
                                                size="small"
                                                variant="contained"
                                                color="error"
                                                startIcon={<CancelIcon />}
                                                onClick={() =>
                                                    handleApprovalClick(record, "REJECTED")
                                                }
                                            >
                                                Từ chối
                                            </Button>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* View Record Dialog */}
            <Dialog
                open={viewDialogOpen}
                onClose={() => setViewDialogOpen(false)}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle>Chi tiết Bệnh án: {selectedRecord?.medicalRecordName}</DialogTitle>
                <DialogContent sx={{ pt: 2, maxHeight: "70vh", overflow: "auto" }}>
                    {detailLoading ? (
                        <Box display="flex" justifyContent="center" py={4}>
                            <CircularProgress />
                        </Box>
                    ) : selectedRecord ? (
                        <Stack spacing={3}>
                            {/* Thông tin bệnh nhân */}
                            <Box>
                                <Typography variant="h6" mb={1}>
                                    Thông tin Bệnh nhân
                                </Typography>
                                <Stack spacing={1}>
                                    <Typography>
                                        <strong>Tên:</strong>{" "}
                                        {selectedRecord.user?.fullName || "-"}
                                    </Typography>
                                    <Typography>
                                        <strong>SĐT:</strong>{" "}
                                        {selectedRecord.user?.phone || "-"}
                                    </Typography>
                                </Stack>
                            </Box>

                            <Divider />

                            {/* Thông tin bác sĩ */}
                            <Box>
                                <Typography variant="h6" mb={1}>
                                    Thông tin Bác sĩ
                                </Typography>
                                <Stack spacing={1}>
                                    <Typography>
                                        <strong>Tên:</strong>{" "}
                                        {selectedRecord.doctor?.fullName || "-"}
                                    </Typography>
                                    <Typography>
                                        <strong>Chuyên khoa:</strong>{" "}
                                        {selectedRecord.doctor?.specialization || "-"}
                                    </Typography>
                                </Stack>
                            </Box>

                            <Divider />

                            {/* Bệnh án y tế */}
                            <Box>
                                <Typography variant="h6" mb={1}>
                                    Bệnh án Y tế
                                </Typography>
                                <Stack spacing={1}>
                                    <Box>
                                        <Typography variant="body2" color="textSecondary">
                                            Triệu chứng:
                                        </Typography>
                                        <Typography>
                                            {(selectedRecord.symptoms || []).join(", ") || "-"}
                                        </Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="body2" color="textSecondary">
                                            Ghi chú lâm sàng:
                                        </Typography>
                                        <Typography>
                                            {selectedRecord.clinicalNote || "-"}
                                        </Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="body2" color="textSecondary">
                                            Kết luận:
                                        </Typography>
                                        <Typography>{selectedRecord.conclusion || "-"}</Typography>
                                    </Box>
                                </Stack>
                            </Box>

                            {/* Kết quả xét nghiệm */}
                            {(selectedRecord.labResults || []).length > 0 && (
                                <>
                                    <Divider />
                                    <Box>
                                        <Typography variant="h6" mb={1}>
                                            Kết quả Xét nghiệm
                                        </Typography>
                                        <TableContainer component={Paper} variant="outlined">
                                            <Table size="small">
                                                <TableHead>
                                                    <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                                        <TableCell>Tên xét nghiệm</TableCell>
                                                        <TableCell>Kết quả</TableCell>
                                                        <TableCell>Chuẩn bình thường</TableCell>
                                                    </TableRow>
                                                </TableHead>
                                                <TableBody>
                                                    {selectedRecord.labResults.map((lab) => (
                                                        <TableRow key={lab.id}>
                                                            <TableCell>{lab.testName}</TableCell>
                                                            <TableCell>{lab.resultValue}</TableCell>
                                                            <TableCell>{lab.normalRange}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </TableContainer>
                                    </Box>
                                </>
                            )}

                            {/* Kết quả hình ảnh */}
                            {(selectedRecord.imagingResults || []).length > 0 && (
                                <>
                                    <Divider />
                                    <Box>
                                        <Typography variant="h6" mb={1}>
                                            Kết quả Hình ảnh
                                        </Typography>
                                        {selectedRecord.imagingResults.map((img) => (
                                            <Card key={img.id} sx={{ mb: 2 }}>
                                                <CardContent>
                                                    <Typography
                                                        variant="subtitle2"
                                                        fontWeight="bold"
                                                    >
                                                        {getImagingLabel(img)}
                                                    </Typography>
                                                    <Typography variant="body2">
                                                        {getImagingDescription(img)}
                                                    </Typography>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </Box>
                                </>
                            )}

                            {/* Phác đồ điều trị */}
                            {selectedRecord.treatmentPlan && (
                                <>
                                    <Divider />
                                    <Box>
                                        <Typography variant="h6" mb={1}>
                                            Phác đồ Điều trị
                                        </Typography>
                                        <Stack spacing={1}>
                                            <Typography>
                                                <strong>Tiêu đề:</strong>{" "}
                                                {selectedRecord.treatmentPlan.title}
                                            </Typography>
                                            <Typography>
                                                <strong>Mục tiêu:</strong>{" "}
                                                {selectedRecord.treatmentPlan.treatmentGoal}
                                            </Typography>
                                            <Box>
                                                <Typography variant="body2" color="textSecondary">
                                                    Hướng dẫn:
                                                </Typography>
                                                <ul>
                                                    {(selectedRecord.treatmentPlan.instructions ||
                                                        []).map((inst, idx) => (
                                                        <li key={idx}>{inst}</li>
                                                    ))}
                                                </ul>
                                            </Box>
                                            {selectedRecord.treatmentPlan.followUpDate && (
                                                <Typography>
                                                    <strong>Tái khám:</strong>{" "}
                                                    {selectedRecord.treatmentPlan.followUpDate}
                                                </Typography>
                                            )}
                                        </Stack>
                                    </Box>
                                </>
                            )}

                            {/* Đơn thuốc */}
                            {selectedRecord.prescription && (
                                <>
                                    <Divider />
                                    <Box>
                                        <Typography variant="h6" mb={1}>
                                            Đơn Thuốc
                                        </Typography>
                                        <Typography mb={1}>
                                            <strong>Cấp phát bởi:</strong>{" "}
                                            {selectedRecord.prescription.prescribedBy}
                                        </Typography>
                                        {(selectedRecord.prescription.medicines || []).length >
                                            0 && (
                                            <TableContainer
                                                component={Paper}
                                                variant="outlined"
                                                sx={{ mb: 1 }}
                                            >
                                                <Table size="small">
                                                    <TableHead>
                                                        <TableRow
                                                            sx={{ backgroundColor: "#f5f5f5" }}
                                                        >
                                                            <TableCell>Tên Thuốc</TableCell>
                                                            <TableCell>Cách dùng</TableCell>
                                                            <TableCell>Số lượng</TableCell>
                                                        </TableRow>
                                                    </TableHead>
                                                    <TableBody>
                                                        {(
                                                            selectedRecord.prescription.medicines ||
                                                            []
                                                        ).map((med, idx) => (
                                                                <TableRow key={idx}>
                                                                    <TableCell>
                                                                        {med.medicineName}
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        {med.usage}
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        {med.quantity}
                                                                    </TableCell>
                                                                </TableRow>
                                                            ),
                                                        )}
                                                    </TableBody>
                                                </Table>
                                            </TableContainer>
                                        )}
                                        <Typography>
                                            <strong>Lời dặn:</strong>{" "}
                                            {selectedRecord.prescription.generalAdvice || "-"}
                                        </Typography>
                                    </Box>
                                </>
                            )}
                        </Stack>
                    ) : null}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewDialogOpen(false)}>Đóng</Button>
                </DialogActions>
            </Dialog>

            {/* Approval Dialog */}
            <Dialog
                open={approveDialogOpen}
                onClose={() => setApproveDialogOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>
                    {approvalAction === "APPROVED" ? "Phê duyệt" : "Từ chối"} Bệnh án
                </DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <Stack spacing={2}>
                        <Typography>
                            {approvalAction === "APPROVED"
                                ? "Xác nhận phê duyệt bệnh án này?"
                                : "Xác nhận từ chối bệnh án này?"}
                        </Typography>
                        <TextField
                            fullWidth
                            label="Ghi chú (tùy chọn)"
                            multiline
                            rows={3}
                            value={approvalNote}
                            onChange={(e) => setApprovalNote(e.target.value)}
                            placeholder={
                                approvalAction === "REJECTED"
                                    ? "Lý do từ chối..."
                                    : "Ghi chú bổ sung..."
                            }
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setApproveDialogOpen(false)}>Hủy</Button>
                    <Button
                        variant="contained"
                        color={approvalAction === "APPROVED" ? "success" : "error"}
                        onClick={handleSubmitApproval}
                    >
                        {approvalAction === "APPROVED" ? "Phê duyệt" : "Từ chối"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
