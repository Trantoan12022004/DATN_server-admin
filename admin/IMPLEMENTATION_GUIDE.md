# 🏥 Healthcare Doctor Management System - Implementation Guide

## ✅ Completed (Phase 1 & 2)

- Database schema with roles, doctor services, medical records, treatment plans, prescriptions
- JWT authentication middleware
- Backend API routes (doctors, appointments, medical records)
- Frontend: Login with JWT, Dynamic Layout with role-based menu
- DoctorManagement page (list, create, assign services)

## 🚀 Remaining Implementation (Phase 3 & 4)

### 1. AppointmentQueue.tsx (`/appointment-queue`)

**Purpose**: Admin manages waiting list with drag-drop reordering and doctor assignment

**Key Features**:

- Filter appointments by date and service
- Display queue in order
- Drag-drop to reorder (using dnd-kit)
- Assign/change doctor
- Start appointment (changes status to IN_PROGRESS, creates MedicalRecord)
- Cancel appointment

**API Calls**:

```typescript
GET /appointments/admin/queue?date=2026-06-08&serviceId=1
PATCH /appointments/:id/assign-doctor { doctorId: number }
PATCH /appointments/:id/queue-order { queuePosition?: number, appointmentOrder?: number }
PATCH /appointments/:id { status: "IN_PROGRESS" | "COMPLETED" | "CANCELED" }
```

**Implementation Notes**:

- Use `@dnd-kit/sortable` for drag-drop (already installed)
- Store appointment order in DB to persist across sessions
- After starting appointment, auto-create medical record via POST /medical-records/:appointmentId/start

---

### 2. MedicalRecordApproval.tsx (`/medical-records-approval`)

**Purpose**: Admin reviews and approves/rejects medical records filled by doctors

**Key Features**:

- List medical records with status = PENDING_APPROVAL
- Show patient info, doctor info, appointment details
- Display medical record (symptoms, notes, conclusion)
- Show treatment plan (if exists)
- Show prescription (if exists)
- Approve/Reject buttons with optional comment

**API Calls**:

```typescript
GET /medical-records/:id
PATCH /medical-records/:id/approve {
  approvalStatus: "APPROVED" | "REJECTED",
  approvalNote?: string
}
```

**Implementation Notes**:

- When APPROVED: appointment status → COMPLETED, send notification to doctor
- When REJECTED: send notification to doctor with rejection reason
- Batch approval would require additional backend logic

---

### 3. DoctorDashboard.tsx (`/doctor/dashboard`)

**Purpose**: Doctor views today's schedule and appointments

**Key Features**:

- Display today's date
- Filter by logged-in doctor ID
- List appointments: patient name, phone, service, time, queue position
- Status badge (CONFIRMED, IN_PROGRESS, COMPLETED)
- "Bắt đầu Khám" button → start appointment + create medical record
- "Xem Bệnh án" button → navigate to MedicalRecordForm
- Real-time status updates

**API Calls**:

```typescript
GET /doctors/:doctorId/schedule?date=TODAY
// Returns appointments assigned to doctor for the day
```

**Implementation Notes**:

- Get doctor ID from localStorage (user.id)
- Poll or use websocket for real-time updates
- "Bắt đầu" button first calls POST /medical-records/:appointmentId/start
- Then navigates to `/doctor/medical-record-form/:appointmentId`

---

### 4. MedicalRecordForm.tsx (`/doctor/medical-record-form/:appointmentId`)

**Purpose**: Doctor fills medical record, treatment plan, and prescription

**Key Features**:

- Appointment info (patient, service, date, time)
- **Section 1: Medical Record**
    - Symptoms: Multi-value input (array of strings)
    - Clinical note: textarea
    - Conclusion: textarea
    - Lab results table: testName, resultValue, normalRange, unit (add/edit/delete rows)
    - Imaging results: image URLs, result text, conclusion text

- **Section 2: Treatment Plan**
    - Title, treatment goal
    - Instructions: array of strings (add/remove)
    - Follow-up date
    - Doctor note

- **Section 3: Prescription**
    - Prescribed by (auto-filled with doctor name)
    - Medicines: table with medicineName, usage, quantity, note
    - General advice

- **Buttons**:
    - "Lưu Nháp" → saves with status: DRAFT
    - "Gửi Phê duyệt" → saves with status: PENDING_APPROVAL + notify admin
    - Show approval status & rejection notes (if any)

**API Calls**:

```typescript
POST /medical-records/:appointmentId/start
PATCH /medical-records/:id { symptoms[], clinicalNote, conclusion }
POST /treatment-plans { medicalRecordId, title, treatmentGoal, instructions[], followUpDate, doctorNote }
PATCH /treatment-plans/:id { title, treatmentGoal, instructions[], followUpDate, doctorNote }
POST /prescriptions { medicalRecordId, prescribedBy, medicines[], generalAdvice }
PATCH /prescriptions/:id { prescribedBy, medicines[], generalAdvice }
GET /medical-records/:id (to load existing record)
```

**Implementation Notes**:

- Load appointment + medical record on mount
- Create/update medical record, treatment plan, prescription separately
- Use tabs or sections to organize the form
- Validate required fields before submit
- Show loading states during API calls
- Display approval status from GET /medical-records/:id

---

## 📋 Complete Implementation Checklist

### Frontend Routes in App.tsx:

```typescript
// Add these routes with RequireAuth
<Route path="/doctors" element={<RequireAuth requiredRole="ADMIN"><Layout><DoctorManagement/></Layout></RequireAuth>}/>
<Route path="/appointment-queue" element={<RequireAuth requiredRole="ADMIN"><Layout><AppointmentQueue/></Layout></RequireAuth>}/>
<Route path="/medical-records-approval" element={<RequireAuth requiredRole="ADMIN"><Layout><MedicalRecordApproval/></Layout></RequireAuth>}/>
<Route path="/doctor/dashboard" element={<RequireAuth requiredRole="DOCTOR"><Layout><DoctorDashboard/></Layout></RequireAuth>}/>
<Route path="/doctor/medical-record-form/:appointmentId" element={<RequireAuth requiredRole="DOCTOR"><Layout><MedicalRecordForm/></Layout></RequireAuth>}/>
```

### Component Files to Create:

- [ ] `admin/src/pages/AppointmentQueue.tsx`
- [ ] `admin/src/pages/MedicalRecordApproval.tsx`
- [ ] `admin/src/pages/DoctorDashboard.tsx`
- [ ] `admin/src/pages/MedicalRecordForm.tsx`

### Optional Helper Components:

- [ ] `admin/src/components/MedicalRecordViewer.tsx` - Display medical record in read-only mode
- [ ] `admin/src/components/TreatmentPlanViewer.tsx` - Display treatment plan
- [ ] `admin/src/components/PrescriptionViewer.tsx` - Display prescription

---

## 🔑 Key API Response Examples

### GET /doctors

```json
{
    "status": "ok",
    "data": [
        {
            "id": 2,
            "fullName": "BS. Nguyễn Văn Minh",
            "phone": "0909001001",
            "email": "minh@example.com",
            "specialization": "Chuyên khoa Nội",
            "doctorServices": [{ "service": { "id": 1, "serviceName": "Gói xét nghiệm..." } }],
            "createdAt": "2026-06-08T..."
        }
    ]
}
```

### GET /appointments/admin/queue

```json
{
    "status": "ok",
    "data": {
        "date": "2026-06-08",
        "queue": [
            {
                "id": 1,
                "fullName": "Nguyễn Văn A",
                "phone": "0909001111",
                "reason": "Khám tổng quát",
                "timeSlot": "09:00 - 09:30",
                "status": "CONFIRMED",
                "queuePosition": 1,
                "appointmentOrder": 1,
                "doctorId": 2,
                "doctor": { "id": 2, "fullName": "BS. Minh", "specialization": "..." },
                "service": { "id": 1, "serviceName": "..." }
            }
        ]
    }
}
```

### GET /medical-records/:id

```json
{
  "status": "ok",
  "data": {
    "id": 1,
    "medicalRecordName": "Bệnh án 123",
    "symptoms": ["Đau đầu", "Sốt"],
    "clinicalNote": "...",
    "conclusion": "...",
    "status": "PENDING_APPROVAL",
    "approvalNote": null,
    "labResults": [...],
    "imagingResults": [...],
    "treatmentPlan": { "id": 1, "title": "...", ... },
    "prescription": { "id": 1, "medicines": [...], ... },
    "doctor": { "id": 2, "fullName": "BS. Minh" },
    "user": { "id": 3, "fullName": "Nguyễn Văn A" }
  }
}
```

---

## 🧪 Testing the System

### 1. Test Login

- Admin: phone `0909000999`, password `admin123`
- Doctor: phone `0909001001-0909001005`, password `doctor123`

### 2. Test Doctor Management

- Navigate to `/doctors` (admin only)
- Create new doctor
- Assign services to doctor

### 3. Test Appointment Queue

- Create appointment via `/appointments` page (existing)
- Update appointment status to CONFIRMED
- Navigate to `/appointment-queue`
- Assign doctor, reorder queue, start appointment

### 4. Test Medical Record Flow

- After starting appointment, navigate to `/doctor/dashboard`
- Click "Xem Bệnh án" to open MedicalRecordForm
- Fill medical record, treatment plan, prescription
- Submit for approval
- Switch to admin, navigate to `/medical-records-approval`
- Approve/reject record

---

## 💡 Tips & Best Practices

1. **Error Handling**: Always wrap API calls in try-catch, show error alerts to user
2. **Loading States**: Show CircularProgress while loading, disable buttons during submission
3. **Validation**: Check required fields before API calls
4. **Notifications**: Use Material-UI Alert/Snackbar for success/error messages
5. **Responsive Design**: Use Material-UI Grid/Stack for responsive layouts
6. **TypeScript**: Define interfaces for all API responses (like `Doctor`, `Appointment`, etc.)
7. **Accessibility**: Use proper labels, ARIA attributes, keyboard navigation
8. **Performance**: Use useMemo/useCallback for expensive operations, lazy load heavy components

---

## 🐛 Common Issues & Solutions

**Issue**: JWT token not being sent in requests

- **Solution**: Check that apiClient.interceptors.request.use is properly adding Authorization header

**Issue**: 401 Unauthorized errors

- **Solution**: Token may have expired (7 days). Re-login with admin/doctor credentials

**Issue**: Appointments not showing in queue

- **Solution**: Appointments must have status: CONFIRMED or IN_PROGRESS. Check GET /appointments to verify

**Issue**: Drag-drop not working

- **Solution**: Ensure dnd-kit is properly installed and imported. Check console for errors

**Issue**: Medical record form not loading

- **Solution**: Ensure appointmentId is valid in URL. Check that medical record exists via GET /medical-records/:id

---

## 📞 Support

For questions or issues:

1. Check backend logs: `npm run dev` in `/test` folder
2. Check frontend console: F12 → Console tab
3. Test API manually using Postman or curl
4. Verify database has correct data: `npx prisma studio` in `/test` folder
