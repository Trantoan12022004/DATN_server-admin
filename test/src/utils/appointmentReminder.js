const { prisma } = require("../db/prisma");
const { createNotification } = require("./notificationService");

const REMINDER_24H_MIN_MS = 24 * 60 * 60 * 1000;
const REMINDER_24H_MAX_MS = 26 * 60 * 60 * 1000;
const REMINDER_2H_MIN_MS = 2 * 60 * 60 * 1000;
const REMINDER_2H_MAX_MS = 4 * 60 * 60 * 1000;
const DEFAULT_INTERVAL_MS = 30 * 1000; // test: check mỗi 30 giây
const APP_TIME_ZONE = process.env.APP_TIMEZONE || "Asia/Ho_Chi_Minh";

function parseTimeSlotStart(timeSlot) {
    if (typeof timeSlot !== "string") return null;
    const match = timeSlot.match(/(\d{1,2})\s*:\s*(\d{2})/);
    if (!match) return null;

    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

    return { hours, minutes };
}

function getTimeZoneParts(date) {
    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: APP_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const map = {};
    for (const part of parts) {
        if (part.type !== "literal") {
            map[part.type] = part.value;
        }
    }

    return {
        year: Number(map.year),
        month: Number(map.month),
        day: Number(map.day),
        hour: Number(map.hour),
        minute: Number(map.minute),
        second: Number(map.second),
    };
}

function getTimeZoneOffsetMs(date) {
    const parts = getTimeZoneParts(date);
    const localAsUtc = Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
        parts.second,
    );

    return localAsUtc - date.getTime();
}

function makeDateInTimeZone({ year, month, day, hour, minute }) {
    const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
    const offsetMs = getTimeZoneOffsetMs(utcGuess);
    return new Date(utcGuess.getTime() - offsetMs);
}

function formatDateTimeInTimeZone(date) {
    return new Intl.DateTimeFormat("vi-VN", {
        timeZone: APP_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    }).format(date);
}

function getAppointmentStart(appointment) {
    if (!appointment?.scheduledDate) return null;
    const baseDate = new Date(appointment.scheduledDate);
    if (Number.isNaN(baseDate.getTime())) return null;

    const baseParts = getTimeZoneParts(baseDate);
    const time = parseTimeSlotStart(appointment.timeSlot);
    const hours = time ? time.hours : baseParts.hour;
    const minutes = time ? time.minutes : baseParts.minute;

    return makeDateInTimeZone({
        year: baseParts.year,
        month: baseParts.month,
        day: baseParts.day,
        hour: hours,
        minute: minutes,
    });
}

function formatDateTime(date, timeSlot) {
    const dateText = date instanceof Date ? date.toLocaleDateString("vi-VN") : "";
    const timeText = typeof timeSlot === "string" && timeSlot.trim() ? ` (${timeSlot.trim()})` : "";
    return `${dateText}${timeText}`.trim();
}

function isWithinRange(diffMs, minMs, maxMs) {
    return diffMs >= minMs && diffMs <= maxMs;
}

let isRunning = false;

async function runReminderTick({ intervalMs }) {
    if (isRunning) return;
    isRunning = true;

    try {
        const now = new Date();
        const upperBound = new Date(now.getTime() + REMINDER_24H_MAX_MS);
        const lowerBound = now;

        const appointments = await prisma.appointment.findMany({
            where: {
                status: "CONFIRMED",
                userId: { not: null },
                scheduledDate: {
                    gte: lowerBound,
                    lte: upperBound,
                },
            },
            select: {
                id: true,
                userId: true,
                scheduledDate: true,
                timeSlot: true,
                reminder24hSentAt: true,
                reminder2hSentAt: true,
            },
        });

        console.log(`Now: ${now.toISOString()} (${formatDateTimeInTimeZone(now)})`);
        console.log(
            `Window: ${lowerBound.toISOString()} -> ${upperBound.toISOString()} (total=${appointments.length})`,
        );

        let nearest = null;
        for (const appointment of appointments) {
            const appointmentStart = getAppointmentStart(appointment);
            if (!appointmentStart) continue;

            const diffMs = appointmentStart.getTime() - now.getTime();
            if (diffMs <= 0) continue;

            if (!nearest || diffMs < nearest.diffMs) {
                nearest = {
                    id: appointment.id,
                    userId: appointment.userId,
                    diffMs,
                    appointmentStart,
                    scheduledDate: appointment.scheduledDate,
                    timeSlot: appointment.timeSlot,
                    reminder24hSentAt: appointment.reminder24hSentAt,
                    reminder2hSentAt: appointment.reminder2hSentAt,
                };
            }
        }

        if (nearest) {
            const totalSeconds = Math.max(0, Math.floor(nearest.diffMs / 1000));
            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;
            const dateText = formatDateTime(nearest.appointmentStart, "");
            const within24h = isWithinRange(
                nearest.diffMs,
                REMINDER_24H_MIN_MS,
                REMINDER_24H_MAX_MS,
            );
            const within2h = isWithinRange(nearest.diffMs, REMINDER_2H_MIN_MS, REMINDER_2H_MAX_MS);

            console.log(
                `Nearest appointment: id=${nearest.id} user=${nearest.userId} start=${nearest.appointmentStart.toISOString()} (${formatDateTimeInTimeZone(
                    nearest.appointmentStart,
                )}) ${dateText}`,
            );
            console.log(`Remaining: ${hours}h ${minutes}m ${seconds}s diffMs=${nearest.diffMs}`);
            console.log(
                `Ranges: 24h=[${REMINDER_24H_MIN_MS}..${REMINDER_24H_MAX_MS}] inRange=${within24h} sentAt=${nearest.reminder24hSentAt?.toISOString?.() || "null"}`,
            );
            console.log(
                `Ranges: 2h=[${REMINDER_2H_MIN_MS}..${REMINDER_2H_MAX_MS}] inRange=${within2h} sentAt=${nearest.reminder2hSentAt?.toISOString?.() || "null"}`,
            );

            if (within24h && !nearest.reminder24hSentAt) {
                const dateText24h = formatDateTime(nearest.appointmentStart, nearest.timeSlot);
                await createNotification({
                    userId: nearest.userId,
                    title: "Nhac nho lich kham",
                    body: `Con 1 ngay nua den lich kham cua ban. (${dateText24h})`,
                    type: "APPOINTMENT_REMINDER_24H",
                    data: {
                        appointmentId: nearest.id,
                        scheduledDate: nearest.scheduledDate?.toISOString?.() || null,
                        timeSlot: nearest.timeSlot,
                    },
                });

                await prisma.appointment.update({
                    where: { id: nearest.id },
                    data: { reminder24hSentAt: now },
                });

                console.log(
                    `Sent reminder 24h for appointment ${nearest.id} (user ${nearest.userId})`,
                );
            }

            if (within2h && !nearest.reminder2hSentAt) {
                const dateText2h = formatDateTime(nearest.appointmentStart, nearest.timeSlot);
                await createNotification({
                    userId: nearest.userId,
                    title: "Nhac nho lich kham",
                    body: `Con 2 gio nua den lich kham cua ban. (${dateText2h})`,
                    type: "APPOINTMENT_REMINDER_2H",
                    data: {
                        appointmentId: nearest.id,
                        scheduledDate: nearest.scheduledDate?.toISOString?.() || null,
                        timeSlot: nearest.timeSlot,
                    },
                });

                await prisma.appointment.update({
                    where: { id: nearest.id },
                    data: { reminder2hSentAt: now },
                });

                console.log(
                    `Sent reminder 2h for appointment ${nearest.id} (user ${nearest.userId})`,
                );
            }
        } else {
            console.log("Nearest appointment: none");
        }
    } catch (error) {
        console.error("Reminder job error:", error?.message || error);
    } finally {
        isRunning = false;
    }
}

function startAppointmentReminderJob() {
    const enabled =
        String(process.env.ENABLE_APPOINTMENT_REMINDERS || "true")
            .trim()
            .toLowerCase() !== "false";
    if (!enabled) return;

    const intervalMs =
        Number(process.env.APPOINTMENT_REMINDER_INTERVAL_MS || "") || DEFAULT_INTERVAL_MS;

    setTimeout(() => {
        runReminderTick({ intervalMs });
    }, 5000);

    setInterval(() => {
        runReminderTick({ intervalMs });
    }, intervalMs);

    console.log(`Appointment reminder job started (interval ${intervalMs}ms)`);
}

module.exports = { startAppointmentReminderJob };
