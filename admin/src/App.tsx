import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Users from "./pages/Users";
import Appointment from "./pages/Appointment";
import Login from "./pages/Login";
import MedicalHistory from "./pages/MedicalHistory";
import Support from "./pages/Support";
import DoctorManagement from "./pages/DoctorManagement";
import AppointmentQueue from "./pages/AppointmentQueue";
import MedicalRecordApproval from "./pages/MedicalRecordApproval";
import DoctorDashboard from "./pages/DoctorDashboard";
import MedicalRecordForm from "./pages/MedicalRecordForm";

interface User {
    role: "ADMIN" | "USER" | "DOCTOR";
}

function RequireAuth({
    children,
    requiredRole,
}: {
    children: JSX.Element;
    requiredRole?: "ADMIN" | "DOCTOR";
}) {
    const location = useLocation();
    const raw = typeof window !== "undefined" ? localStorage.getItem("adminUser") : null;
    const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;

    if (!raw || !token) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    try {
        const user = JSON.parse(raw) as User;
        if (requiredRole && user.role !== requiredRole) {
            return <Navigate to="/login" replace />;
        }
    } catch {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return children;
}

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route
                path="/"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <Home />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/users"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <Users />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/appointments"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <Appointment />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/medical-records"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <MedicalHistory />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/support"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <Support />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/doctors"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <DoctorManagement />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/appointment-queue"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <AppointmentQueue />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/medical-records-approval"
                element={
                    <RequireAuth requiredRole="ADMIN">
                        <Layout>
                            <MedicalRecordApproval />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/doctor/dashboard"
                element={
                    <RequireAuth requiredRole="DOCTOR">
                        <Layout>
                            <DoctorDashboard />
                        </Layout>
                    </RequireAuth>
                }
            />
            <Route
                path="/doctor/medical-record-form/:appointmentId"
                element={
                    <RequireAuth requiredRole="DOCTOR">
                        <Layout>
                            <MedicalRecordForm />
                        </Layout>
                    </RequireAuth>
                }
            />
        </Routes>
    );
}
