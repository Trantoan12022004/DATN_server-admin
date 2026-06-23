import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Box,
    Button,
    Card,
    CardContent,
    Stack,
    TextField,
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
    Tab,
    Tabs,
    IconButton,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import SendIcon from "@mui/icons-material/Send";
import api from "../api/apiClient";
import { formatMedicalRecordStatus } from "../utils/statusLabels";

interface TabPanelProps {
    children?: React.ReactNode;
    index: number;
    value: number;
}

function TabPanel(props: TabPanelProps) {
    const { children, value, index, ...other } = props;
    return (
        <div role="tabpanel" hidden={value !== index} {...other}>
            {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
        </div>
    );
}

interface Appointment {
    id: number;
    fullName: string;
    phone: string;
    timeSlot: string;
    service?: { serviceName: string };
}

interface LabResult {
    id?: number;
    testName: string;
    resultValue: string;
    normalRange: string;
}

interface ImagingResult {
    id?: number;
    imagingType: string;
    resultText: string;
    imageUrl?: string;
}

function mapImagingFromApi(img: {
    id?: number;
    imageUrls?: string[];
    resultText?: string | null;
    conclusionText?: string | null;
}): ImagingResult {
    const rawText = img.resultText || "";
    const colonIndex = rawText.indexOf(": ");
    if (colonIndex > 0) {
        return {
            id: img.id,
            imagingType: rawText.slice(0, colonIndex),
            resultText: rawText.slice(colonIndex + 2),
            imageUrl: img.imageUrls?.[0] || "",
        };
    }
    return {
        id: img.id,
        imagingType: img.conclusionText || "Hình ảnh",
        resultText: rawText,
        imageUrl: img.imageUrls?.[0] || "",
    };
}

function mapImagingToApi(img: ImagingResult) {
    return {
        imageUrls: img.imageUrl ? [img.imageUrl] : [],
        resultText: img.imagingType
            ? `${img.imagingType}: ${img.resultText || ""}`.trim()
            : img.resultText || undefined,
        conclusionText: img.imagingType || undefined,
    };
}

interface MedicalRecord {
    id: number;
    symptoms: string[];
    clinicalNote: string;
    conclusion: string;
    status: string;
    approvalNote?: string;
    labResults: LabResult[];
    imagingResults: ImagingResult[];
    treatmentPlan?: any;
    prescription?: any;
}

export default function MedicalRecordForm() {
    const { appointmentId } = useParams<{ appointmentId: string }>();
    const navigate = useNavigate();

    const [tabValue, setTabValue] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Data
    const [appointment, setAppointment] = useState<Appointment | null>(null);
    const [medicalRecord, setMedicalRecord] = useState<MedicalRecord | null>(null);

    // Medical Record fields
    const [symptoms, setSymptoms] = useState<string[]>([]);
    const [symptomsInput, setSymptomsInput] = useState("");
    const [clinicalNote, setClinicalNote] = useState("");
    const [conclusion, setConclusion] = useState("");

    // Lab Results
    const [labResults, setLabResults] = useState<LabResult[]>([]);
    const [labDialog, setLabDialog] = useState(false);
    const [editingLabIndex, setEditingLabIndex] = useState<number | null>(null);
    const [labForm, setLabForm] = useState<LabResult>({
        testName: "",
        resultValue: "",
        normalRange: "",
    });

    // Imaging Results
    const [imagingResults, setImagingResults] = useState<ImagingResult[]>([]);
    const [imagingDialog, setImagingDialog] = useState(false);
    const [editingImagingIndex, setEditingImagingIndex] = useState<number | null>(null);
    const [imagingForm, setImagingForm] = useState<ImagingResult>({
        imagingType: "",
        resultText: "",
        imageUrl: "",
    });

    // Treatment Plan
    const [treatmentTitle, setTreatmentTitle] = useState("");
    const [treatmentGoal, setTreatmentGoal] = useState("");
    const [instructions, setInstructions] = useState<string[]>([]);
    const [instructionsInput, setInstructionsInput] = useState("");
    const [followUpDate, setFollowUpDate] = useState("");

    // Prescription
    const [prescribedBy, setPrescribedBy] = useState("");
    const [medicines, setMedicines] = useState<
        Array<{ medicineName: string; usage: string; quantity: number }>
    >([]);
    const [medicineDialog, setMedicineDialog] = useState(false);
    const [editingMedicineIndex, setEditingMedicineIndex] = useState<number | null>(null);
    const [medicineForm, setMedicineForm] = useState({
        medicineName: "",
        usage: "",
        quantity: 0,
    });
    const [generalAdvice, setGeneralAdvice] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [deletedLabIds, setDeletedLabIds] = useState<number[]>([]);
    const [deletedImagingIds, setDeletedImagingIds] = useState<number[]>([]);

    useEffect(() => {
        if (appointmentId) {
            fetchData();
        }
    }, [appointmentId]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            // Fetch medical record by appointmentId
            const recRes = await api.get(`/medical-records/appointment/${appointmentId}`);
            const record = recRes.data?.data;
            if (record) {
                setAppointment(record.appointment);
                setMedicalRecord(record);
                setSymptoms(record.symptoms || []);
                setClinicalNote(record.clinicalNote || "");
                setConclusion(record.conclusion || "");
                setLabResults(record.labResults || []);
                setImagingResults((record.imagingResults || []).map(mapImagingFromApi));

                if (record.treatmentPlan) {
                    setTreatmentTitle(record.treatmentPlan.title || "");
                    setTreatmentGoal(record.treatmentPlan.treatmentGoal || "");
                    setInstructions(record.treatmentPlan.instructions || []);
                    setFollowUpDate(record.treatmentPlan.followUpDate || "");
                }

                if (record.prescription) {
                    setPrescribedBy(record.prescription.prescribedBy || "");
                    setMedicines(record.prescription.medicines || []);
                    setGeneralAdvice(record.prescription.generalAdvice || "");
                }
            }

            // Get logged-in doctor name
            const user = JSON.parse(localStorage.getItem("adminUser") || "{}");
            setPrescribedBy(user.fullName || "");
        } catch (err: any) {
            if (err?.response?.status === 404 && appointmentId) {
                try {
                    await api.post(`/medical-records/${appointmentId}/start`);
                    await fetchData();
                    return;
                } catch (startErr: any) {
                    setError(
                        startErr?.response?.data?.message ||
                            "Không thể tạo bệnh án. Bác sĩ phải tiếp nhận bệnh nhân (vào khám) trước.",
                    );
                }
            } else {
                setError(err?.response?.data?.message || "Lỗi tải dữ liệu");
            }
        } finally {
            setLoading(false);
        }
    };

    // Symptoms handlers
    const addSymptom = () => {
        if (symptomsInput.trim()) {
            setSymptoms([...symptoms, symptomsInput.trim()]);
            setSymptomsInput("");
        }
    };

    const removeSymptom = (index: number) => {
        setSymptoms(symptoms.filter((_, i) => i !== index));
    };

    // Lab Result handlers
    const openLabDialog = (index?: number) => {
        if (index !== undefined) {
            setEditingLabIndex(index);
            setLabForm(labResults[index]);
        } else {
            setEditingLabIndex(null);
            setLabForm({ testName: "", resultValue: "", normalRange: "" });
        }
        setLabDialog(true);
    };

    const saveLabResult = () => {
        if (!labForm.testName || !labForm.resultValue) {
            setError("Vui lòng điền đầy đủ thông tin xét nghiệm");
            return;
        }
        if (editingLabIndex !== null) {
            const updated = [...labResults];
            updated[editingLabIndex] = labForm;
            setLabResults(updated);
        } else {
            setLabResults([...labResults, labForm]);
        }
        setLabDialog(false);
    };

    const removeLabResult = (index: number) => {
        const removed = labResults[index];
        if (removed?.id) {
            setDeletedLabIds((prev) => [...prev, removed.id!]);
        }
        setLabResults(labResults.filter((_, i) => i !== index));
    };

    // Imaging Result handlers
    const openImagingDialog = (index?: number) => {
        if (index !== undefined) {
            setEditingImagingIndex(index);
            setImagingForm(imagingResults[index]);
        } else {
            setEditingImagingIndex(null);
            setImagingForm({ imagingType: "", resultText: "", imageUrl: "" });
        }
        setImagingDialog(true);
    };

    const saveImagingResult = () => {
        if (!imagingForm.imagingType) {
            setError("Vui lòng điền loại hình ảnh");
            return;
        }
        if (editingImagingIndex !== null) {
            const updated = [...imagingResults];
            updated[editingImagingIndex] = imagingForm;
            setImagingResults(updated);
        } else {
            setImagingResults([...imagingResults, imagingForm]);
        }
        setImagingDialog(false);
    };

    const removeImagingResult = (index: number) => {
        const removed = imagingResults[index];
        if (removed?.id) {
            setDeletedImagingIds((prev) => [...prev, removed.id!]);
        }
        setImagingResults(imagingResults.filter((_, i) => i !== index));
    };

    // Instructions handlers
    const addInstruction = () => {
        if (instructionsInput.trim()) {
            setInstructions([...instructions, instructionsInput.trim()]);
            setInstructionsInput("");
        }
    };

    const removeInstruction = (index: number) => {
        setInstructions(instructions.filter((_, i) => i !== index));
    };

    // Medicine handlers
    const openMedicineDialog = (index?: number) => {
        if (index !== undefined) {
            setEditingMedicineIndex(index);
            setMedicineForm(medicines[index]);
        } else {
            setEditingMedicineIndex(null);
            setMedicineForm({ medicineName: "", usage: "", quantity: 0 });
        }
        setMedicineDialog(true);
    };

    const saveMedicine = () => {
        if (!medicineForm.medicineName || !medicineForm.usage || medicineForm.quantity <= 0) {
            setError("Vui lòng điền đầy đủ thông tin thuốc");
            return;
        }
        if (editingMedicineIndex !== null) {
            const updated = [...medicines];
            updated[editingMedicineIndex] = medicineForm;
            setMedicines(updated);
        } else {
            setMedicines([...medicines, medicineForm]);
        }
        setMedicineDialog(false);
    };

    const removeMedicine = (index: number) => {
        setMedicines(medicines.filter((_, i) => i !== index));
    };

    const handleSaveDraft = async (options?: { silent?: boolean }) => {
        if (!medicalRecord) return false;
        if (!options?.silent) {
            setError(null);
            setSubmitting(true);
        }
        try {
            await api.patch(`/medical-records/${medicalRecord.id}`, {
                symptoms,
                clinicalNote,
                conclusion,
            });

            for (const id of deletedLabIds) {
                await api.delete(`/medical-records/lab-results/${id}`);
            }
            for (const id of deletedImagingIds) {
                await api.delete(`/medical-records/imaging-results/${id}`);
            }
            setDeletedLabIds([]);
            setDeletedImagingIds([]);

            for (const lab of labResults) {
                if (!lab.id) {
                    const res = await api.post("/medical-records/lab-results", {
                        medicalRecordId: medicalRecord.id,
                        testName: lab.testName,
                        resultValue: lab.resultValue,
                        normalRange: lab.normalRange,
                    });
                    lab.id = res.data?.data?.id;
                }
            }

            for (const img of imagingResults) {
                if (!img.id) {
                    const res = await api.post("/medical-records/imaging-results", {
                        medicalRecordId: medicalRecord.id,
                        ...mapImagingToApi(img),
                    });
                    img.id = res.data?.data?.id;
                }
            }

            if (treatmentTitle || treatmentGoal) {
                if (!treatmentTitle.trim() || !treatmentGoal.trim()) {
                    setError("Phác đồ điều trị cần cả tiêu đề và mục tiêu");
                    return false;
                }
                const followUpIso = followUpDate
                    ? new Date(followUpDate).toISOString()
                    : undefined;
                if (medicalRecord.treatmentPlan) {
                    await api.patch(
                        `/medical-records/treatment-plans/${medicalRecord.treatmentPlan.id}`,
                        {
                            title: treatmentTitle,
                            treatmentGoal,
                            instructions,
                            followUpDate: followUpIso,
                        },
                    );
                } else {
                    const res = await api.post("/medical-records/treatment-plans", {
                        medicalRecordId: medicalRecord.id,
                        title: treatmentTitle,
                        treatmentGoal,
                        instructions,
                        followUpDate: followUpIso,
                    });
                    medicalRecord.treatmentPlan = res.data?.data;
                }
            }

            if (medicines.length > 0 || generalAdvice) {
                if (medicalRecord.prescription) {
                    await api.patch(
                        `/medical-records/prescriptions/${medicalRecord.prescription.id}`,
                        {
                            prescribedBy,
                            medicines,
                            generalAdvice,
                        },
                    );
                } else {
                    const res = await api.post("/medical-records/prescriptions", {
                        medicalRecordId: medicalRecord.id,
                        prescribedBy,
                        medicines,
                        generalAdvice,
                    });
                    medicalRecord.prescription = res.data?.data;
                }
            }

            if (!options?.silent) {
                setSuccess("Lưu nháp thành công");
            }
            return true;
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi lưu bệnh án");
            return false;
        } finally {
            if (!options?.silent) {
                setSubmitting(false);
            }
        }
    };

    const handleSubmitForApproval = async () => {
        if (!medicalRecord || !conclusion) {
            setError("Vui lòng điền kết luận trước khi gửi phê duyệt");
            return;
        }

        setError(null);
        setSubmitting(true);
        try {
            const saved = await handleSaveDraft({ silent: true });
            if (!saved) return;

            await api.patch(`/medical-records/${medicalRecord.id}`, {
                status: "PENDING_APPROVAL",
            });

            setSuccess("Gửi phê duyệt thành công");
            setTimeout(() => navigate("/doctor/dashboard"), 2000);
        } catch (err: any) {
            setError(err?.response?.data?.message || "Lỗi gửi phê duyệt");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
                <CircularProgress />
            </Box>
        );
    }

    if (!medicalRecord) {
        return <Alert severity="error">Không tìm thấy bệnh án</Alert>;
    }

    return (
        <Box>
            {/* Appointment Info */}
            {appointment && (
                <Card sx={{ mb: 3, backgroundColor: "#e3f2fd" }}>
                    <CardContent>
                        <Typography variant="h6" mb={1}>
                            Thông tin Bệnh nhân
                        </Typography>
                        <Stack direction="row" spacing={4}>
                            <Typography>
                                <strong>Tên:</strong> {appointment.fullName}
                            </Typography>
                            <Typography>
                                <strong>SĐT:</strong> {appointment.phone}
                            </Typography>
                            <Typography>
                                <strong>Giờ:</strong> {appointment.timeSlot}
                            </Typography>
                            {appointment.service && (
                                <Typography>
                                    <strong>Dịch vụ:</strong> {appointment.service.serviceName}
                                </Typography>
                            )}
                        </Stack>
                    </CardContent>
                </Card>
            )}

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

            {/* Status indicator */}
            {medicalRecord.status === "PENDING_APPROVAL" && (
                <Alert severity="info" sx={{ mb: 2 }}>
                    Bệnh án đang chờ phê duyệt từ quản lý viên
                </Alert>
            )}
            {medicalRecord.status === "APPROVED" && (
                <Alert severity="success" sx={{ mb: 2 }}>
                    Bệnh án đã được phê duyệt
                </Alert>
            )}
            {medicalRecord.status === "REJECTED" && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    Bệnh án bị từ chối ({formatMedicalRecordStatus(medicalRecord.status)}).
                    Lý do: {medicalRecord.approvalNote || "-"}. Vui lòng chỉnh sửa và gửi duyệt lại.
                </Alert>
            )}
            {medicalRecord.status === "DRAFT" && (
                <Alert severity="info" sx={{ mb: 2 }}>
                    Trạng thái bệnh án: {formatMedicalRecordStatus(medicalRecord.status)}
                </Alert>
            )}

            {/* Tabs */}
            <Card>
                <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
                    <Tab label="Bệnh án Y tế" />
                    <Tab label="Xét nghiệm & Hình ảnh" />
                    <Tab label="Phác đồ Điều trị" />
                    <Tab label="Đơn Thuốc" />
                </Tabs>

                {/* Tab 1: Medical Record */}
                <TabPanel value={tabValue} index={0}>
                    <Stack spacing={2}>
                        {/* Symptoms */}
                        <Box>
                            <Typography variant="subtitle1" fontWeight="bold" mb={1}>
                                Triệu chứng
                            </Typography>
                            <Stack direction="row" spacing={1} mb={2}>
                                <TextField
                                    fullWidth
                                    placeholder="Nhập triệu chứng..."
                                    value={symptomsInput}
                                    onChange={(e) => setSymptomsInput(e.target.value)}
                                    onKeyPress={(e) => {
                                        if (e.key === "Enter") {
                                            addSymptom();
                                        }
                                    }}
                                />
                                <Button variant="contained" onClick={addSymptom}>
                                    Thêm
                                </Button>
                            </Stack>
                            <Stack direction="row" spacing={1} flexWrap="wrap">
                                {symptoms.map((symptom, idx) => (
                                    <Chip
                                        key={idx}
                                        label={symptom}
                                        onDelete={() => removeSymptom(idx)}
                                        color="primary"
                                        variant="outlined"
                                    />
                                ))}
                            </Stack>
                        </Box>

                        {/* Clinical Note */}
                        <TextField
                            fullWidth
                            label="Ghi chú Lâm sàng"
                            multiline
                            rows={4}
                            value={clinicalNote}
                            onChange={(e) => setClinicalNote(e.target.value)}
                        />

                        {/* Conclusion */}
                        <TextField
                            fullWidth
                            label="Kết luận"
                            multiline
                            rows={4}
                            value={conclusion}
                            onChange={(e) => setConclusion(e.target.value)}
                            required
                        />
                    </Stack>
                </TabPanel>

                {/* Tab 2: Lab & Imaging */}
                <TabPanel value={tabValue} index={1}>
                    <Stack spacing={3}>
                        {/* Lab Results */}
                        <Box>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                mb={2}
                            >
                                <Typography variant="subtitle1" fontWeight="bold">
                                    Kết quả Xét nghiệm
                                </Typography>
                                <Button
                                    size="small"
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={() => openLabDialog()}
                                >
                                    Thêm
                                </Button>
                            </Stack>
                            {labResults.length > 0 ? (
                                <TableContainer component={Paper} variant="outlined">
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                                <TableCell>Tên xét nghiệm</TableCell>
                                                <TableCell>Kết quả</TableCell>
                                                <TableCell>Chuẩn bình thường</TableCell>
                                                <TableCell width={100}>Hành động</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {labResults.map((lab, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell>{lab.testName}</TableCell>
                                                    <TableCell>{lab.resultValue}</TableCell>
                                                    <TableCell>{lab.normalRange}</TableCell>
                                                    <TableCell>
                                                        <Stack direction="row" spacing={0.5}>
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => openLabDialog(idx)}
                                                            >
                                                                <EditIcon fontSize="small" />
                                                            </IconButton>
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => removeLabResult(idx)}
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
                            ) : (
                                <Typography variant="body2" color="textSecondary">
                                    Chưa có kết quả xét nghiệm
                                </Typography>
                            )}
                        </Box>

                        {/* Imaging Results */}
                        <Box>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                mb={2}
                            >
                                <Typography variant="subtitle1" fontWeight="bold">
                                    Kết quả Hình ảnh
                                </Typography>
                                <Button
                                    size="small"
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={() => openImagingDialog()}
                                >
                                    Thêm
                                </Button>
                            </Stack>
                            {imagingResults.length > 0 ? (
                                <Stack spacing={2}>
                                    {imagingResults.map((img, idx) => (
                                        <Card key={idx} variant="outlined">
                                            <CardContent>
                                                <Stack
                                                    direction="row"
                                                    justifyContent="space-between"
                                                    alignItems="flex-start"
                                                >
                                                    <Box flex={1}>
                                                        <Typography
                                                            variant="subtitle2"
                                                            fontWeight="bold"
                                                        >
                                                            {img.imagingType}
                                                        </Typography>
                                                        <Typography variant="body2">
                                                            {img.resultText || "-"}
                                                        </Typography>
                                                        {img.imageUrl && (
                                                            <Typography variant="caption">
                                                                URL: {img.imageUrl}
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                    <Stack direction="row" spacing={0.5}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => openImagingDialog(idx)}
                                                        >
                                                            <EditIcon fontSize="small" />
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => removeImagingResult(idx)}
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Stack>
                                                </Stack>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </Stack>
                            ) : (
                                <Typography variant="body2" color="textSecondary">
                                    Chưa có kết quả hình ảnh
                                </Typography>
                            )}
                        </Box>
                    </Stack>
                </TabPanel>

                {/* Tab 3: Treatment Plan */}
                <TabPanel value={tabValue} index={2}>
                    <Stack spacing={2}>
                        <TextField
                            fullWidth
                            label="Tiêu đề Phác đồ"
                            value={treatmentTitle}
                            onChange={(e) => setTreatmentTitle(e.target.value)}
                        />
                        <TextField
                            fullWidth
                            label="Mục tiêu Điều trị"
                            multiline
                            rows={3}
                            value={treatmentGoal}
                            onChange={(e) => setTreatmentGoal(e.target.value)}
                        />

                        {/* Instructions */}
                        <Box>
                            <Typography variant="subtitle1" fontWeight="bold" mb={1}>
                                Hướng dẫn
                            </Typography>
                            <Stack direction="row" spacing={1} mb={2}>
                                <TextField
                                    fullWidth
                                    placeholder="Nhập hướng dẫn..."
                                    value={instructionsInput}
                                    onChange={(e) => setInstructionsInput(e.target.value)}
                                    onKeyPress={(e) => {
                                        if (e.key === "Enter") {
                                            addInstruction();
                                        }
                                    }}
                                />
                                <Button variant="contained" onClick={addInstruction}>
                                    Thêm
                                </Button>
                            </Stack>
                            <Stack spacing={1}>
                                {instructions.map((inst, idx) => (
                                    <Chip
                                        key={idx}
                                        label={inst}
                                        onDelete={() => removeInstruction(idx)}
                                    />
                                ))}
                            </Stack>
                        </Box>

                        <TextField
                            fullWidth
                            label="Ngày Tái khám"
                            type="date"
                            value={followUpDate}
                            onChange={(e) => setFollowUpDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                        />
                    </Stack>
                </TabPanel>

                {/* Tab 4: Prescription */}
                <TabPanel value={tabValue} index={3}>
                    <Stack spacing={2}>
                        <TextField
                            fullWidth
                            label="Cấp phát bởi"
                            value={prescribedBy}
                            onChange={(e) => setPrescribedBy(e.target.value)}
                            disabled
                        />

                        {/* Medicines */}
                        <Box>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                mb={2}
                            >
                                <Typography variant="subtitle1" fontWeight="bold">
                                    Danh sách Thuốc
                                </Typography>
                                <Button
                                    size="small"
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={() => openMedicineDialog()}
                                >
                                    Thêm
                                </Button>
                            </Stack>
                            {medicines.length > 0 ? (
                                <TableContainer component={Paper} variant="outlined">
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                                                <TableCell>Tên Thuốc</TableCell>
                                                <TableCell>Cách dùng</TableCell>
                                                <TableCell>Số lượng</TableCell>
                                                <TableCell width={100}>Hành động</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {medicines.map((med, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell>{med.medicineName}</TableCell>
                                                    <TableCell>{med.usage}</TableCell>
                                                    <TableCell>{med.quantity}</TableCell>
                                                    <TableCell>
                                                        <Stack direction="row" spacing={0.5}>
                                                            <IconButton
                                                                size="small"
                                                                onClick={() =>
                                                                    openMedicineDialog(idx)
                                                                }
                                                            >
                                                                <EditIcon fontSize="small" />
                                                            </IconButton>
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => removeMedicine(idx)}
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
                            ) : (
                                <Typography variant="body2" color="textSecondary">
                                    Chưa có thuốc nào
                                </Typography>
                            )}
                        </Box>

                        <TextField
                            fullWidth
                            label="Lời dặn Chung"
                            multiline
                            rows={3}
                            value={generalAdvice}
                            onChange={(e) => setGeneralAdvice(e.target.value)}
                        />
                    </Stack>
                </TabPanel>
            </Card>

            {/* Action Buttons */}
            <Stack direction="row" spacing={2} mt={3} justifyContent="flex-end">
                <Button
                    variant="outlined"
                    startIcon={<SaveIcon />}
                    onClick={handleSaveDraft}
                    disabled={
                        submitting ||
                        medicalRecord.status === "APPROVED" ||
                        medicalRecord.status === "PENDING_APPROVAL"
                    }
                >
                    Lưu Nháp
                </Button>
                <Button
                    variant="contained"
                    startIcon={<SendIcon />}
                    onClick={handleSubmitForApproval}
                    disabled={
                        submitting ||
                        !conclusion ||
                        medicalRecord.status === "PENDING_APPROVAL" ||
                        medicalRecord.status === "APPROVED"
                    }
                >
                    Gửi Phê duyệt
                </Button>
            </Stack>

            {/* Lab Result Dialog */}
            <Dialog open={labDialog} onClose={() => setLabDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingLabIndex !== null ? "Sửa" : "Thêm"} Xét nghiệm</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <Stack spacing={2}>
                        <TextField
                            fullWidth
                            label="Tên xét nghiệm"
                            value={labForm.testName}
                            onChange={(e) => setLabForm({ ...labForm, testName: e.target.value })}
                        />
                        <TextField
                            fullWidth
                            label="Kết quả"
                            value={labForm.resultValue}
                            onChange={(e) =>
                                setLabForm({ ...labForm, resultValue: e.target.value })
                            }
                        />
                        <TextField
                            fullWidth
                            label="Chuẩn bình thường"
                            value={labForm.normalRange}
                            onChange={(e) =>
                                setLabForm({ ...labForm, normalRange: e.target.value })
                            }
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setLabDialog(false)}>Hủy</Button>
                    <Button variant="contained" onClick={saveLabResult}>
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Imaging Result Dialog */}
            <Dialog
                open={imagingDialog}
                onClose={() => setImagingDialog(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>{editingImagingIndex !== null ? "Sửa" : "Thêm"} Hình ảnh</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <Stack spacing={2}>
                        <TextField
                            fullWidth
                            label="Kết Quả"
                            value={imagingForm.imagingType}
                            onChange={(e) =>
                                setImagingForm({ ...imagingForm, imagingType: e.target.value })
                            }
                        />
                        <TextField
                            fullWidth
                            label="Kết Luận"
                            multiline
                            rows={2}
                            value={imagingForm.resultText}
                            onChange={(e) =>
                                setImagingForm({ ...imagingForm, resultText: e.target.value })
                            }
                        />
                        <TextField
                            fullWidth
                            label="URL Hình ảnh (nếu có)"
                            value={imagingForm.imageUrl}
                            onChange={(e) =>
                                setImagingForm({ ...imagingForm, imageUrl: e.target.value })
                            }
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setImagingDialog(false)}>Hủy</Button>
                    <Button variant="contained" onClick={saveImagingResult}>
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Medicine Dialog */}
            <Dialog
                open={medicineDialog}
                onClose={() => setMedicineDialog(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>{editingMedicineIndex !== null ? "Sửa" : "Thêm"} Thuốc</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <Stack spacing={2}>
                        <TextField
                            fullWidth
                            label="Tên Thuốc"
                            value={medicineForm.medicineName}
                            onChange={(e) =>
                                setMedicineForm({ ...medicineForm, medicineName: e.target.value })
                            }
                        />
                        <TextField
                            fullWidth
                            label="Cách dùng"
                            placeholder="vd: 1 viên 3 lần/ngày"
                            value={medicineForm.usage}
                            onChange={(e) =>
                                setMedicineForm({ ...medicineForm, usage: e.target.value })
                            }
                        />
                        <TextField
                            fullWidth
                            label="Số lượng"
                            type="number"
                            value={medicineForm.quantity}
                            onChange={(e) =>
                                setMedicineForm({
                                    ...medicineForm,
                                    quantity: parseInt(e.target.value) || 0,
                                })
                            }
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setMedicineDialog(false)}>Hủy</Button>
                    <Button variant="contained" onClick={saveMedicine}>
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
