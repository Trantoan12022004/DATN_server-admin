# 📋 Phân Tích Dự Án - Đồ Án Tốt Nghiệp

## Ứng dụng đặt lịch khám bệnh (Medical Appointment Booking System)

---

## 1. Tổng Quan Kiến Trúc

Dự án theo mô hình **Client-Server Architecture (3-tier)**, bao gồm 3 thành phần chính:

```mermaid
graph TB
    subgraph "Client Layer"
        A["📱 Android App (Kotlin)"]
        B["🖥️ Admin Panel (React + TypeScript)"]
    end
    subgraph "Server Layer"
        C["⚙️ REST API Server (Node.js + Express 5)"]
        D["📖 Swagger API Docs"]
    end
    subgraph "Data Layer"
        E["🐘 PostgreSQL 16 (Docker)"]
        F["🔗 Prisma ORM"]
    end
    subgraph "External Services"
        G["🔔 Firebase Cloud Messaging (FCM v1)"]
        H["💬 Zalo Notification Service (ZNS)"]
        I["🤖 Google Gemini / OpenAI API"]
        J["☁️ Cloudinary (Image CDN)"]
    end

    A --> C
    B --> C
    C --> F
    F --> E
    C --> G
    C --> H
    C --> I
    A -.-> J
```

---

## 2. Công Nghệ Sử Dụng

### 2.1. Backend Server (`test/`)

| Công nghệ | Phiên bản | Vai trò |
|---|---|---|
| **Node.js** | Runtime | JavaScript server-side runtime |
| **Express.js** | v5.2.1 | Web framework (phiên bản mới nhất) |
| **Prisma ORM** | v6.8.2 | Object-Relational Mapping cho PostgreSQL |
| **PostgreSQL** | v16 | Hệ quản trị CSDL quan hệ |
| **Docker Compose** | - | Container hóa database |
| **dotenv** | v16.5.0 | Quản lý biến môi trường |
| **google-auth-library** | v9.15.1 | Xác thực với Google APIs (FCM) |
| **swagger-ui-express** | v5.0.1 | API documentation tự động |
| **Nodemon** | v3.1.10 | Hot-reload trong development |

### 2.2. Admin Panel (`admin/`)

| Công nghệ | Phiên bản | Vai trò |
|---|---|---|
| **React** | v18.2.0 | UI library |
| **TypeScript** | v5.2.2 | Type-safe JavaScript |
| **Vite** | v5.2.0 | Build tool & dev server |
| **Material UI (MUI)** | v5.14.0 | Component library |
| **@emotion/react** | v11.11.0 | CSS-in-JS styling |
| **react-router-dom** | v6.14.0 | Client-side routing |
| **@dnd-kit** | v6/v10 | Drag & Drop (kéo thả sắp xếp hàng đợi) |
| **Axios** | v1.4.0 | HTTP client |

### 2.3. Mobile App (Android - Kotlin)

> Dựa trên file [note.kt](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/note.kt)

| Công nghệ | Vai trò |
|---|---|
| **Kotlin** | Ngôn ngữ lập trình chính |
| **MVVM Architecture** | ViewModel + LiveData/StateFlow |
| **Coroutines + Flow** | Lập trình bất đồng bộ |
| **Material Design** | UI components (BottomSheetDialog, RadioGroup...) |
| **ViewBinding** | Binding UI elements |
| **Lifecycle** | lifecycleScope, collectLatest |

### 2.4. Dịch Vụ Bên Ngoài (External Services)

| Dịch vụ | Mục đích |
|---|---|
| **Firebase Cloud Messaging (FCM v1)** | Push notification đến mobile |
| **Zalo Notification Service (ZNS)** | Gửi OTP qua Zalo |
| **Google Gemini API** (`gemini-2.5-flash`) | Chatbot AI tư vấn sức khỏe |
| **OpenAI API** (`gpt-4o-mini`) | Chatbot AI (provider thay thế) |
| **Cloudinary** | Lưu trữ & phân phối hình ảnh CDN |

---

## 3. Mô Hình Cơ Sở Dữ Liệu (Database Schema)

```mermaid
erDiagram
    User ||--o{ Appointment : "đặt lịch"
    User ||--o{ Appointment : "đặt hộ"
    User ||--o{ Appointment : "bác sĩ khám"
    User ||--o{ MedicalRecord : "bệnh nhân"
    User ||--o{ MedicalRecord : "bác sĩ"
    User ||--o{ Notification : "nhận"
    User ||--o{ NotificationDevice : "thiết bị"
    User ||--o{ ChatThread : "trò chuyện"
    User ||--o{ SupportRequest : "yêu cầu hỗ trợ"
    User ||--o{ UserRelation : "quan hệ"
    User ||--o{ DoctorService : "dịch vụ BS"

    Service ||--o{ Appointment : "dịch vụ"
    Service ||--o{ DoctorService : "dịch vụ BS"
    Service ||--o{ ServiceItem : "hạng mục"

    Appointment ||--o| MedicalRecord : "bệnh án"

    MedicalRecord ||--o{ LabResult : "xét nghiệm"
    MedicalRecord ||--o{ ImagingResult : "hình ảnh"
    MedicalRecord ||--o| TreatmentPlan : "phác đồ"
    MedicalRecord ||--o| Prescription : "đơn thuốc"
    MedicalRecord ||--o{ SupportRequest : "hỗ trợ"

    ChatThread ||--o{ ChatMessage : "tin nhắn"
```

### Các Model Chính (18 models):

| Model | Mô tả |
|---|---|
| `User` | Người dùng (3 roles: ADMIN, USER, DOCTOR) |
| `Service` | Gói dịch vụ khám bệnh (21 gói) |
| `DoctorService` | Liên kết bác sĩ - dịch vụ (many-to-many) |
| `Appointment` | Lịch hẹn khám (5 trạng thái + queue status) |
| `MedicalRecord` | Bệnh án điện tử |
| `LabResult` | Kết quả xét nghiệm |
| `ImagingResult` | Kết quả chẩn đoán hình ảnh |
| `TreatmentPlan` | Phác đồ điều trị |
| `Prescription` | Đơn thuốc |
| `Notification` | Thông báo trong app |
| `NotificationDevice` | FCM device tokens |
| `OtpSession` | Phiên xác thực OTP |
| `UserRelation` | Quan hệ người thân (13 loại) |
| `ChatThread` / `ChatMessage` | Chatbot AI |
| `SupportRequest` | Yêu cầu hỗ trợ |
| `Banner` | Banner quảng cáo |

---

## 4. Lý Thuyết & Design Patterns Áp Dụng

### 4.1. Kiến Trúc & Patterns

| Lý thuyết / Pattern | Nơi áp dụng | Chi tiết |
|---|---|---|
| **RESTful API** | Backend | 12 route modules, CRUD operations, HTTP verbs đúng chuẩn (GET, POST, PATCH, DELETE) |
| **MVC (Model-View-Controller)** | Toàn bộ | Model (Prisma Schema), View (React/Android), Controller (Express Routes) |
| **MVVM** | Android | ViewModel + StateFlow + UI binding |
| **ORM (Object-Relational Mapping)** | Prisma | Type-safe database queries, migrations, seeding |
| **Middleware Pattern** | Express | Auth middleware, CORS, logging, error handling |
| **Role-Based Access Control (RBAC)** | Auth middleware | 3 roles: ADMIN, USER, DOCTOR với quyền khác nhau |
| **SPA (Single Page Application)** | Admin Panel | React Router, client-side navigation |

### 4.2. Xác Thực & Bảo Mật

| Lý thuyết | Chi tiết |
|---|---|
| **JWT (JSON Web Token)** | Tự implement (không dùng thư viện), HMAC-SHA256, TTL 7 ngày |
| **OTP (One-Time Password)** | 6 chữ số, SHA-256 hash, rate limiting, max attempts |
| **Password Hashing** | SHA-256 hash |
| **Verify Token Flow** | UUID token sau verify OTP, TTL 15 phút |
| **CORS** | Whitelist origins cho admin dev server |
| **Bearer Token** | Authorization header pattern |

### 4.3. Hệ Thống Thông Báo

| Lý thuyết | Chi tiết |
|---|---|
| **Push Notification (FCM v1)** | Firebase Cloud Messaging HTTP v1 API, OAuth2 service account |
| **Scheduled Job / Polling** | `setInterval` reminder job, kiểm tra lịch hẹn mỗi 30 giây |
| **Reminder System** | 2 mốc nhắc: 24 giờ trước và 2 giờ trước lịch khám |
| **Timezone-aware** | `Intl.DateTimeFormat` với `Asia/Ho_Chi_Minh` |

### 4.4. Chatbot AI

| Lý thuyết | Chi tiết |
|---|---|
| **Multi-provider AI** | Hỗ trợ cả Gemini và OpenAI, switch qua env config |
| **Conversational Memory** | Lưu lịch sử chat trong DB, gửi context (tối đa 50 tin nhắn) |
| **System Prompt Engineering** | Custom prompt cho trợ lý y tế |
| **Thread-based Chat** | Mỗi cuộc trò chuyện là 1 thread riêng |

### 4.5. Quản Lý Hàng Đợi Phòng Khám (Queue Management)

| Lý thuyết | Chi tiết |
|---|---|
| **Queue Data Structure** | Hàng đợi bệnh nhân với `queuePosition` và `appointmentOrder` |
| **Drag & Drop Reordering** | @dnd-kit cho kéo thả sắp xếp thứ tự |
| **State Machine** | Appointment: PENDING → CONFIRMED → IN_PROGRESS → COMPLETED/CANCELED |
| **Queue State Machine** | Queue: PENDING → CONFIRMED → IN_PROGRESS → COMPLETED |
| **Serializable Transaction** | Prisma `$transaction` với isolation level để đảm bảo queue order |
| **Auto-renumbering** | Tự động đánh lại số thứ tự khi có thay đổi |

### 4.6. Workflow Khám Bệnh (Business Logic)

```mermaid
stateDiagram-v2
    [*] --> PENDING: Bệnh nhân đặt lịch
    PENDING --> CONFIRMED: Admin xác nhận
    PENDING --> CANCELED: Admin/User hủy
    CONFIRMED --> IN_PROGRESS: Admin tiếp nhận + gán bác sĩ
    CONFIRMED --> CANCELED: Admin/User hủy
    IN_PROGRESS --> COMPLETED: Admin phê duyệt bệnh án
    IN_PROGRESS --> CANCELED: Hủy

    state IN_PROGRESS {
        [*] --> Queue_PENDING: Vào hàng đợi
        Queue_PENDING --> Queue_CONFIRMED: BS tiếp nhận
        Queue_CONFIRMED --> Queue_IN_PROGRESS: BS bắt đầu khám
        Queue_IN_PROGRESS --> Queue_COMPLETED: BS hoàn thành
        Queue_PENDING --> Queue_CANCELED: BS hủy
    }
```

### 4.7. Bệnh Án Điện Tử (Medical Record Workflow)

```mermaid
stateDiagram-v2
    [*] --> DRAFT: BS tạo bệnh án
    DRAFT --> PENDING_APPROVAL: BS gửi phê duyệt
    PENDING_APPROVAL --> APPROVED: Admin phê duyệt
    PENDING_APPROVAL --> REJECTED: Admin từ chối
    REJECTED --> DRAFT: BS sửa lại
```

### 4.8. Các Lý Thuyết Khác

| Lý thuyết | Chi tiết |
|---|---|
| **Containerization** | Docker Compose cho PostgreSQL |
| **Database Migration** | Prisma Migrate để quản lý schema changes |
| **Seed Data** | 38KB seed file với dữ liệu mẫu (21 dịch vụ, users, banners...) |
| **API Documentation** | Swagger/OpenAPI auto-generated (41KB swagger spec) |
| **Environment Configuration** | `.env` cho cấu hình linh hoạt (demo/production mode) |
| **Graceful Shutdown** | SIGINT/SIGTERM handlers, đóng DB connection |
| **Request Logging** | Middleware log method, URL, status, duration |
| **Error Handling** | Centralized error handler middleware |
| **Pagination** | Offset-based pagination (page, pageSize) cho chat messages |
| **Đặt hộ (Proxy Booking)** | `userId` (người khám) vs `userIdBook` (người đặt) |
| **Quan hệ gia đình** | 13 loại quan hệ người thân (ông/bà/cha/mẹ/vợ/chồng...) |

---

## 5. Cấu Trúc API Routes (12 modules)

| Route | File | Chức năng |
|---|---|---|
| `/api/auth` | [auth.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/auth.js) | Đăng nhập, đăng ký, OTP, quên mật khẩu |
| `/api/appointments` | [appointment.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/appointment.js) | CRUD lịch hẹn, queue management |
| `/api/medical-records` | [medical-records.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/medical-records.js) | Bệnh án, phác đồ, đơn thuốc |
| `/api/chatbot` | [chatbot.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/chatbot.js) | Chatbot AI (Gemini/OpenAI) |
| `/api/profile` | [profile.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/profile.js) | Hồ sơ người dùng |
| `/api/services` | [services.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/services.js) | Danh sách dịch vụ khám |
| `/api/notifications` | [notifications.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/notifications.js) | Thông báo push |
| `/api/doctors` | [doctors.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/doctors.js) | Quản lý bác sĩ |
| `/api/support-requests` | [supportRequests.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/supportRequests.js) | Yêu cầu hỗ trợ |
| `/api/home` | [home.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/home.js) | Trang chủ app |
| `/api/health` | [health.js](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/test/src/routes/health.js) | Health check |
| `/api/docs` | Swagger UI | API documentation |

---

## 6. Admin Panel - Các Trang Quản Trị

| Trang | File | Chức năng | Role |
|---|---|---|---|
| Dashboard | [Home.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/Home.tsx) | Tổng quan thống kê | ADMIN |
| Users | [Users.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/Users.tsx) | Quản lý người dùng | ADMIN |
| Appointments | [Appointment.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/Appointment.tsx) | Quản lý lịch hẹn (80KB!) | ADMIN |
| Medical Records | [MedicalHistory.jsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/MedicalHistory.jsx) | Lịch sử bệnh án | ADMIN |
| Approval | [MedicalRecordApproval.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/MedicalRecordApproval.tsx) | Phê duyệt bệnh án | ADMIN |
| Queue | [AppointmentQueue.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/AppointmentQueue.tsx) | Hàng đợi phòng khám | ADMIN |
| Doctors | [DoctorManagement.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/DoctorManagement.tsx) | Quản lý bác sĩ | ADMIN |
| Support | [Support.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/Support.tsx) | Yêu cầu hỗ trợ | ADMIN |
| Doctor Dashboard | [DoctorDashboard.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/DoctorDashboard.tsx) | Dashboard bác sĩ | DOCTOR |
| Medical Form | [MedicalRecordForm.tsx](file:///c:/Users/Trant/Documents/Mobile/Doantotnghiep-server/admin/src/pages/MedicalRecordForm.tsx) | Form điền bệnh án | DOCTOR |

---

## 7. Tóm Tắt Công Nghệ Theo Keyword

> Dùng cho phần viết báo cáo đồ án:

- **Backend**: Node.js, Express.js v5, RESTful API
- **Database**: PostgreSQL 16, Prisma ORM, Docker
- **Frontend Admin**: React 18, TypeScript, Vite, Material UI, DnD Kit
- **Mobile**: Kotlin, Android, MVVM, Coroutines, Material Design
- **Authentication**: JWT (self-implemented), OTP via Zalo ZNS, SHA-256 hashing
- **Authorization**: RBAC (Role-Based Access Control)
- **AI/Chatbot**: Google Gemini 2.5 Flash, OpenAI GPT-4o-mini
- **Push Notification**: Firebase Cloud Messaging v1 (HTTP API)
- **OTP Service**: Zalo Notification Service (ZNS)
- **Image Storage**: Cloudinary CDN
- **API Documentation**: Swagger/OpenAPI
- **DevOps**: Docker Compose, Nodemon, Environment-based configuration
