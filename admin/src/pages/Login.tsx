import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Box from "@mui/material/Box";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Alert from "@mui/material/Alert";
import api from "../api/apiClient";

interface LoginResponse {
    user: {
        id: number;
        fullName: string;
        phone: string;
        role: "ADMIN" | "USER" | "DOCTOR";
        [key: string]: any;
    };
    token: string;
    confirmedAppointments?: number;
}

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const [phone, setPhone] = useState("");
    const [hashPassword, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // If already logged in, redirect based on role
        const user = localStorage.getItem("adminUser");
        const token = localStorage.getItem("adminToken");
        if (user && token) {
            try {
                const parsedUser = JSON.parse(user);
                redirectBasedOnRole(parsedUser.role);
            } catch {
                localStorage.removeItem("adminUser");
                localStorage.removeItem("adminToken");
            }
        }
    }, []);

    const redirectBasedOnRole = (role: string) => {
        switch (role) {
            case "ADMIN":
                navigate("/");
                break;
            case "DOCTOR":
                navigate("/doctor/dashboard");
                break;
            case "USER":
                localStorage.removeItem("adminUser");
                localStorage.removeItem("adminToken");
                setError("Tài khoản người dùng không có quyền truy cập trang quản trị");
                break;
            default:
                navigate("/");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const res = await api.post("/auth/login", { phone, hashPassword });
            const data = res.data?.data as LoginResponse;
            if (data?.user && data?.token) {
                // Store user info and token
                localStorage.setItem("adminUser", JSON.stringify(data.user));
                localStorage.setItem("adminToken", data.token);

                // Redirect based on role
                redirectBasedOnRole(data.user.role);
            } else {
                setError("Đăng nhập thất bại - dữ liệu không hợp lệ");
            }
        } catch (err: any) {
            setError(err?.response?.data?.message || "Đăng nhập thất bại");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container component="main" maxWidth="xs">
            <Paper elevation={3} sx={{ mt: 8, p: 4 }}>
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <Avatar sx={{ m: 1, bgcolor: "secondary.main" }}>
                        <LockOutlinedIcon />
                    </Avatar>
                    <Typography component="h1" variant="h5">
                        Đăng nhập
                    </Typography>
                    {error && (
                        <Alert severity="error" sx={{ width: "100%", mt: 2 }}>
                            {error}
                        </Alert>
                    )}
                    <Box
                        component="form"
                        onSubmit={handleSubmit}
                        noValidate
                        sx={{ mt: 2, width: "100%" }}
                    >
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            id="phone"
                            label="Số điện thoại"
                            name="phone"
                            autoComplete="tel"
                            autoFocus
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                        />
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            name="password"
                            label="Mật khẩu"
                            type="password"
                            id="password"
                            autoComplete="current-password"
                            value={hashPassword}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            sx={{ mt: 3, mb: 2 }}
                            disabled={loading}
                        >
                            {loading ? "Đang đăng nhập…" : "Đăng nhập"}
                        </Button>
                    </Box>
                </Box>
            </Paper>
        </Container>
    );
}
