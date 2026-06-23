import React, { useState, useEffect } from "react";
import {
    Box,
    Card,
    CardContent,
    Grid,
    Typography,
    CircularProgress,
    Alert,
    Stack,
} from "@mui/material";
import {
    People as PeopleIcon,
    EventAvailable as EventAvailableIcon,
    Cancel as CancelIcon,
    Today as TodayIcon,
} from "@mui/icons-material";
import api from "../api/apiClient";
import { getTodayDateVN, isTodayVN } from "../utils/date";

interface DashboardStats {
    todayAppointments: number;
    pendingAppointments: number;
    canceledAppointments: number;
    appointmentsIn7Days: number;
}

function StatCard({
    title,
    value,
    icon: Icon,
    color,
}: {
    title: string;
    value: number | string;
    icon: React.ComponentType<any>;
    color: string;
}) {
    return (
        <Card sx={{ height: "100%" }}>
            <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Box>
                        <Typography color="textSecondary" gutterBottom variant="body2">
                            {title}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 600, mt: 1 }}>
                            {value}
                        </Typography>
                    </Box>
                    <Icon sx={{ fontSize: 40, color, opacity: 0.7 }} />
                </Stack>
            </CardContent>
        </Card>
    );
}

export default function Home() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [stats, setStats] = useState<DashboardStats>({
        todayAppointments: 0,
        pendingAppointments: 0,
        canceledAppointments: 0,
        appointmentsIn7Days: 0,
    });

    useEffect(() => {
        const fetchStats = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await api.get("/appointments");
                const allAppointments = res.data?.data || [];

                const todayStr = getTodayDateVN();
                const sevenDaysAgo = new Date();
                sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

                const todayAppointments = allAppointments.filter(
                    (apt: any) =>
                        apt.scheduledDate &&
                        isTodayVN(apt.scheduledDate) &&
                        ["CONFIRMED", "IN_PROGRESS", "COMPLETED"].includes(apt.status),
                ).length;

                const pendingAppointments = allAppointments.filter(
                    (apt: any) => apt.status === "PENDING",
                ).length;

                const canceledAppointments = allAppointments.filter(
                    (apt: any) => apt.status === "CANCELED",
                ).length;

                const appointmentsIn7Days = allAppointments.filter((apt: any) => {
                    if (!apt.scheduledDate) return false;
                    const aptDate = new Date(apt.scheduledDate);
                    return (
                        aptDate >= sevenDaysAgo &&
                        aptDate <= new Date(`${todayStr}T23:59:59+07:00`)
                    );
                }).length;

                setStats({
                    todayAppointments,
                    pendingAppointments,
                    canceledAppointments,
                    appointmentsIn7Days,
                });
            } catch (err) {
                console.error("Failed to fetch statistics", err);
                setError("Không thể tải dữ liệu thống kê");
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    return (
        <Box>
            <Stack direction="column" spacing={3}>
                <Box>
                    <Typography variant="h4" gutterBottom sx={{ fontWeight: 600 }}>
                        Bảng điều khiển
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Chào mừng đến trang quản trị. Dưới đây là tổng quan thống kê.
                    </Typography>
                </Box>

                {loading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
                        <CircularProgress />
                    </Box>
                ) : error ? (
                    <Alert severity="error">{error}</Alert>
                ) : (
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6} md={3}>
                            <StatCard
                                title="Khám ngày hôm nay"
                                value={stats.todayAppointments}
                                icon={TodayIcon}
                                color="#4CAF50"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <StatCard
                                title="Đặt lịch chờ xác nhận"
                                value={stats.pendingAppointments}
                                icon={EventAvailableIcon}
                                color="#2196F3"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <StatCard
                                title="Lịch khám bị hủy"
                                value={stats.canceledAppointments}
                                icon={CancelIcon}
                                color="#F44336"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <StatCard
                                title="Bệnh nhân trong 7 ngày"
                                value={stats.appointmentsIn7Days}
                                icon={PeopleIcon}
                                color="#FF9800"
                            />
                        </Grid>
                    </Grid>
                )}
            </Stack>
        </Box>
    );
}
