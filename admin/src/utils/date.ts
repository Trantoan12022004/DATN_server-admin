const VN_TIMEZONE = "Asia/Ho_Chi_Minh";

/** Ngày hôm nay theo GMT+7, định dạng YYYY-MM-DD (dùng cho input type="date") */
export function getTodayDateVN(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: VN_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

/** So sánh scheduledDate (ISO/string) có phải hôm nay theo GMT+7 không */
export function isTodayVN(dateValue: string | Date): boolean {
    const d = typeof dateValue === "string" ? new Date(dateValue) : dateValue;
    if (Number.isNaN(d.getTime())) return false;

    const dateStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: VN_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(d);

    return dateStr === getTodayDateVN();
}
