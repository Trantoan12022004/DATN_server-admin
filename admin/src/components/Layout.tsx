import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";

const drawerWidth = 240;

interface User {
    id: number;
    fullName: string;
    phone: string;
    role: "ADMIN" | "USER" | "DOCTOR";
    [key: string]: any;
}

export default function Layout({ children }: { children: React.ReactNode }) {
    const navigate = useNavigate();
    const [user, setUser] = useState<User | null>(null);
    const location = useLocation();

    useEffect(() => {
        try {
            const raw = localStorage.getItem("adminUser");
            setUser(raw ? JSON.parse(raw) : null);
        } catch {
            setUser(null);
        }
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("adminUser");
        localStorage.removeItem("adminToken");
        setUser(null);
        navigate("/login");
    };

    // Admin menu items
    const adminMenuItems = [
        { label: "Trang chủ", path: "/" },
        { label: "Quản lý Bác sĩ", path: "/doctors" },
        { label: "Danh sách Khám (Queue)", path: "/appointment-queue" },
        { label: "Phê duyệt Bệnh án", path: "/medical-records-approval" },
        { label: "Người dùng", path: "/users" },
        { label: "Lịch khám", path: "/appointments" },
        { label: "Kết quả khám", path: "/medical-records" },
        { label: "Support", path: "/support" },
    ];

    // Doctor menu items
    const doctorMenuItems = [{ label: "Lịch khám hôm nay", path: "/doctor/dashboard" }];

    const menuItems = user?.role === "DOCTOR" ? doctorMenuItems : adminMenuItems;

    return (
        <Box sx={{ display: "flex" }}>
            <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
                <Toolbar>
                    <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
                        {user?.role === "DOCTOR" ? "Bác sĩ Portal" : "Admin Dashboard"}
                    </Typography>
                    {user && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                            <Typography variant="body2">
                                {user.fullName} ({user.role})
                            </Typography>
                            <Button color="inherit" onClick={handleLogout}>
                                Đăng xuất
                            </Button>
                        </Box>
                    )}
                </Toolbar>
            </AppBar>
            <Drawer
                variant="permanent"
                sx={{
                    width: drawerWidth,
                    [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: "border-box" },
                }}
            >
                <Toolbar />
                <Box sx={{ overflow: "auto" }}>
                    <List>
                        {menuItems.map((item) => (
                            <ListItem
                                key={item.path}
                                button
                                component={Link}
                                to={item.path}
                                selected={
                                    location.pathname === item.path ||
                                    location.pathname.startsWith(item.path)
                                }
                            >
                                <ListItemText primary={item.label} />
                            </ListItem>
                        ))}
                    </List>
                </Box>
            </Drawer>
            <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
                <Toolbar />
                {children}
            </Box>
        </Box>
    );
}
