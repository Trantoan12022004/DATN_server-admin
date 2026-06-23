export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
    PENDING: "Chờ xác nhận",
    CONFIRMED: "Đã xác nhận",
    IN_PROGRESS: "Đang trong quy trình khám",
    COMPLETED: "Hoàn thành",
    CANCELED: "Đã hủy",
};

export const CLINIC_QUEUE_STATUS_LABELS: Record<string, string> = {
    PENDING: "Chờ vào phòng khám",
    CONFIRMED: "Vào khám",
    IN_PROGRESS: "Đang khám",
    COMPLETED: "Hoàn thành khám",
    CANCELED: "Đã hủy",
};

export const MEDICAL_RECORD_STATUS_LABELS: Record<string, string> = {
    DRAFT: "Nháp",
    PENDING_APPROVAL: "Chờ phê duyệt",
    APPROVED: "Đã phê duyệt",
    REJECTED: "Đã từ chối",
};

export function formatAppointmentStatus(status: string) {
    return APPOINTMENT_STATUS_LABELS[status] || status;
}

export function formatClinicQueueStatus(status: string | null | undefined) {
    if (!status) return "-";
    return CLINIC_QUEUE_STATUS_LABELS[status] || status;
}

export function formatMedicalRecordStatus(status: string) {
    return MEDICAL_RECORD_STATUS_LABELS[status] || status;
}
