import React, { useEffect, useState } from "react";
import Typography from "@mui/material/Typography";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import CircularProgress from "@mui/material/CircularProgress";
import api from "../api/apiClient";
import IconButton from "@mui/material/IconButton";
import DeleteIcon from "@mui/icons-material/Delete";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import EditIcon from "@mui/icons-material/Edit";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AddIcon from "@mui/icons-material/Add";
import MenuItem from "@mui/material/MenuItem";

type User = {
    id: number | string;
    fullName?: string;
    phone?: string;
    email?: string;
    role?: string;
    birthDate?: string;
    gender?: string;
    avatarUrl?: string;
    province?: string;
    district?: string;
    ward?: string;
    addressDetail?: string;
    createdAt?: string;
    updatedAt?: string;
};

export default function Users() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(false);
    const [openForm, setOpenForm] = useState(false);
    const [editing, setEditing] = useState<User | null>(null);
    const [openView, setOpenView] = useState(false);
    const [viewUser, setViewUser] = useState<User | null>(null);
    const [viewLoading, setViewLoading] = useState(false);
    const [viewError, setViewError] = useState<string | null>(null);
    const [form, setForm] = useState({
        fullName: "",
        phone: "",
        email: "",
        hashPassword: "",
        birthDate: "",
        gender: "UNKNOWN",
        avatarUrl: "",
        province: "",
        district: "",
        ward: "",
        addressDetail: "",
    });
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const toDateInputValue = (value?: string) => {
        if (!value) return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "";
        return date.toISOString().slice(0, 10);
    };

    const fetchUsers = () => {
        setLoading(true);
        api.get("/profile/users")
            .then((res) => {
                const all = res.data?.data || [];
                setUsers(all.filter((u: User) => !u.role || u.role === "USER"));
            })
            .catch((e) => {
                console.error(e);
                setError("Không tải được danh sách người dùng");
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleDelete = (id: number | string) => {
        if (!confirm("Xác nhận xóa người dùng này?")) return;
        setLoading(true);
        api.delete(`/profile/users/${id}`)
            .then(() => setUsers((prev) => prev.filter((u) => String(u.id) !== String(id))))
            .catch((e) => {
                console.error(e);
                setError(e?.response?.data?.message || "Lỗi xóa người dùng");
            })
            .finally(() => setLoading(false));
    };

    const handleOpenAdd = () => {
        setEditing(null);
        setForm({
            fullName: "",
            phone: "",
            email: "",
            hashPassword: "",
            birthDate: "",
            gender: "UNKNOWN",
            avatarUrl: "",
            province: "",
            district: "",
            ward: "",
            addressDetail: "",
        });
        setOpenForm(true);
    };

    const handleOpenEdit = async (u: User) => {
        setEditing(u);
        setFormError(null);
        setFormLoading(true);
        setOpenForm(true);
        try {
            const res = await api.get(
                `/profile/users/${u.id}?includeRecords=false&includeResults=false`,
            );
            const detail = res.data?.data || u;
            setForm({
                fullName: detail.fullName || "",
                phone: detail.phone || "",
                email: detail.email || "",
                hashPassword: "",
                birthDate: toDateInputValue(detail.birthDate),
                gender: detail.gender || "UNKNOWN",
                avatarUrl: detail.avatarUrl || "",
                province: detail.province || "",
                district: detail.district || "",
                ward: detail.ward || "",
                addressDetail: detail.addressDetail || "",
            });
        } catch (e) {
            console.error(e);
            setFormError("Không tải được dữ liệu user để chỉnh sửa");
        } finally {
            setFormLoading(false);
        }
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            if (editing && editing.id) {
                await api.patch(`/profile/users/${editing.id}`, {
                    fullName: form.fullName,
                    email: form.email,
                    birthDate: form.birthDate || undefined,
                    gender: form.gender || undefined,
                    avatarUrl: form.avatarUrl || undefined,
                    province: form.province || undefined,
                    district: form.district || undefined,
                    ward: form.ward || undefined,
                    addressDetail: form.addressDetail || undefined,
                });
            } else {
                await api.post("/profile/users", {
                    fullName: form.fullName,
                    phone: form.phone,
                    email: form.email,
                    password: form.hashPassword || undefined,
                    birthDate: form.birthDate || undefined,
                    gender: form.gender || undefined,
                    avatarUrl: form.avatarUrl || undefined,
                    province: form.province || undefined,
                    district: form.district || undefined,
                    ward: form.ward || undefined,
                    addressDetail: form.addressDetail || undefined,
                });
            }
            setOpenForm(false);
            fetchUsers();
        } catch (e: any) {
            console.error(e);
            setFormError(e?.response?.data?.message || "Lỗi lưu người dùng");
        } finally {
            setLoading(false);
        }
    };

    const handleView = async (id: number | string) => {
        setViewError(null);
        setViewUser(null);
        setOpenView(true);
        setViewLoading(true);
        try {
            const res = await api.get(
                `/profile/users/${id}?includeRecords=false&includeResults=false`,
            );
            setViewUser(res.data?.data || null);
        } catch (e) {
            setViewError("Không lấy được thông tin user");
            console.error(e);
        } finally {
            setViewLoading(false);
        }
    };

    return (
        <div>
            <Typography variant="h4" gutterBottom>
                Người dùng
            </Typography>
            {error && (
                <Typography color="error" sx={{ mb: 2 }}>
                    {error}
                </Typography>
            )}
            {loading ? (
                <CircularProgress />
            ) : (
                <TableContainer component={Paper}>
                    <Stack direction="row" justifyContent="space-between" sx={{ p: 2 }}>
                        <Typography variant="h6">Danh sách người dùng</Typography>
                        <Button startIcon={<AddIcon />} variant="contained" onClick={handleOpenAdd}>
                            Tạo mới
                        </Button>
                    </Stack>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>ID</TableCell>
                                <TableCell>Tên</TableCell>
                                <TableCell>Số điện thoại</TableCell>
                                <TableCell>Email</TableCell>
                                <TableCell>Hành động</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {users.map((u) => (
                                <TableRow key={String(u.id)}>
                                    <TableCell>{u.id}</TableCell>
                                    <TableCell>{u.fullName}</TableCell>
                                    <TableCell>{u.phone}</TableCell>
                                    <TableCell>{u.email}</TableCell>
                                    <TableCell>
                                        <Stack direction="row" spacing={1}>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleView(u.id)}
                                            >
                                                <VisibilityIcon fontSize="small" />
                                            </IconButton>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleOpenEdit(u)}
                                            >
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                            <IconButton
                                                size="small"
                                                onClick={() => handleDelete(u.id)}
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
            )}

            <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
                <DialogTitle>{editing ? "Chỉnh sửa người dùng" : "Tạo người dùng"}</DialogTitle>
                <DialogContent>
                    {formLoading ? (
                        <CircularProgress />
                    ) : formError ? (
                        <Typography color="error">{formError}</Typography>
                    ) : (
                        <Stack spacing={2} sx={{ mt: 1 }}>
                            <TextField
                                label="Họ và tên"
                                value={form.fullName}
                                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                                fullWidth
                            />
                            <TextField
                                label="Email"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                fullWidth
                            />
                            <TextField
                                label="Ngày sinh"
                                type="date"
                                value={form.birthDate}
                                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                                fullWidth
                                InputLabelProps={{ shrink: true }}
                            />
                            <TextField
                                select
                                label="Giới tính"
                                value={form.gender}
                                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                                fullWidth
                            >
                                <MenuItem value="MALE">MALE</MenuItem>
                                <MenuItem value="FEMALE">FEMALE</MenuItem>
                                <MenuItem value="OTHER">OTHER</MenuItem>
                                <MenuItem value="UNKNOWN">UNKNOWN</MenuItem>
                                <MenuItem value="ALL">ALL</MenuItem>
                            </TextField>
                            <TextField
                                label="Avatar URL"
                                value={form.avatarUrl}
                                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                                fullWidth
                            />
                            <TextField
                                label="Tỉnh / Thành phố"
                                value={form.province}
                                onChange={(e) => setForm({ ...form, province: e.target.value })}
                                fullWidth
                            />
                            <TextField
                                label="Quận / Huyện"
                                value={form.district}
                                onChange={(e) => setForm({ ...form, district: e.target.value })}
                                fullWidth
                            />
                            <TextField
                                label="Phường / Xã"
                                value={form.ward}
                                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                                fullWidth
                            />
                            <TextField
                                label="Địa chỉ chi tiết"
                                value={form.addressDetail}
                                onChange={(e) =>
                                    setForm({ ...form, addressDetail: e.target.value })
                                }
                                fullWidth
                            />
                            {!editing && (
                                <Stack spacing={2}>
                                    <TextField
                                        label="Số điện thoại"
                                        value={form.phone}
                                        onChange={(e) =>
                                            setForm({ ...form, phone: e.target.value })
                                        }
                                        fullWidth
                                    />
                                    <TextField
                                        label="Mật khẩu"
                                        type="password"
                                        value={form.hashPassword}
                                        onChange={(e) =>
                                            setForm({ ...form, hashPassword: e.target.value })
                                        }
                                        fullWidth
                                        helperText="Để trống nếu muốn dùng mật khẩu mặc định"
                                    />
                                </Stack>
                            )}
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenForm(false)}>Hủy</Button>
                    <Button onClick={handleSave} variant="contained">
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={openView} onClose={() => setOpenView(false)} fullWidth maxWidth="sm">
                <DialogTitle>Chi tiết người dùng</DialogTitle>
                <DialogContent>
                    {viewLoading ? (
                        <CircularProgress />
                    ) : viewError ? (
                        <Typography color="error">{viewError}</Typography>
                    ) : viewUser ? (
                        <Stack spacing={1} sx={{ mt: 1 }}>
                            <div>
                                <strong>ID:</strong> {viewUser.id}
                            </div>
                            <div>
                                <strong>Họ và tên:</strong> {viewUser.fullName}
                            </div>
                            <div>
                                <strong>Số điện thoại:</strong> {viewUser.phone}
                            </div>
                            <div>
                                <strong>Email:</strong> {viewUser.email}
                            </div>
                            <div>
                                <strong>Ngày sinh:</strong> {viewUser.birthDate || ""}
                            </div>
                            <div>
                                <strong>Giới tính:</strong> {viewUser.gender || ""}
                            </div>
                            <div>
                                <strong>Địa chỉ:</strong>{" "}
                                {[
                                    viewUser.addressDetail,
                                    viewUser.ward,
                                    viewUser.district,
                                    viewUser.province,
                                ]
                                    .filter(Boolean)
                                    .join(", ")}
                            </div>
                            <div>
                                <strong>Avatar:</strong> {viewUser.avatarUrl || ""}
                            </div>
                            <div>
                                <strong>Created At:</strong> {viewUser.createdAt || ""}
                            </div>
                            <div>
                                <strong>Updated At:</strong> {viewUser.updatedAt || ""}
                            </div>
                        </Stack>
                    ) : (
                        <Typography>Không có dữ liệu</Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenView(false)}>Đóng</Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
