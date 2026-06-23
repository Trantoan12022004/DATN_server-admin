const PORT = Number(process.env.PORT || 8080);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const swaggerSpec = {
    openapi: "3.0.3",
    info: {
        title: "Doantotnghiep API",
        version: "1.0.0",
        description: "API docs (chia nhom, co test case). Ghi chu field nullable trong request.",
    },
    servers: [{ url: BASE_URL }],
    tags: [
        { name: "Health", description: "Kiem tra server" },
        { name: "Home", description: "Banner trang chu" },
        { name: "Services", description: "Dich vu kham" },
        { name: "Profile", description: "Thong tin benh nhan" },
        { name: "Appointments", description: "Dat lich kham" },
        { name: "Auth", description: "Dang nhap" },
        { name: "Notifications", description: "Thong bao va device token" },
    ],
    components: {
        schemas: {
            ApiError: {
                type: "object",
                properties: {
                    status: { type: "string", example: "error" },
                    message: { type: "string", example: "validation error" },
                },
            },
            AppointmentCreateRequest: {
                type: "object",
                required: ["fullName", "scheduledDate", "timeSlot"],
                properties: {
                    userId: {
                        type: "integer",
                        nullable: true,
                        description: "Nullable: co the null/bo trong neu khong co userId",
                        example: 1,
                    },
                    phone: {
                        type: "string",
                        nullable: true,
                        description:
                            "Nullable: co the null/bo trong; neu co se tim user theo phone",
                        example: "0901234567",
                    },
                    serviceId: {
                        type: "integer",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: 2,
                    },
                    fullName: { type: "string", example: "Nguyen Van A" },
                    address: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "12 Ly Thuong Kiet, Q1",
                    },
                    reason: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "Dau dau",
                    },
                    scheduledDate: {
                        type: "string",
                        format: "date-time",
                        example: "2026-06-01T08:00:00.000Z",
                    },
                    timeSlot: { type: "string", example: "08:00-09:00" },
                },
            },
            AppointmentUpdateRequest: {
                type: "object",
                properties: {
                    status: {
                        type: "string",
                        nullable: true,
                        description:
                            "Nullable: co the null/bo trong; valid: PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELED",
                        example: "CONFIRMED",
                    },
                    cancelReason: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "Khong the den",
                    },
                    scheduledDate: {
                        type: "string",
                        format: "date-time",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "2026-06-02T08:00:00.000Z",
                    },
                    timeSlot: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "09:00-10:00",
                    },
                    address: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "28 Nguyen Hue, Q1",
                    },
                    reason: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "Tai kham",
                    },
                },
            },
            AuthLoginRequest: {
                type: "object",
                required: ["phone"],
                properties: {
                    phone: { type: "string", example: "0901234567" },
                    password: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null neu dung hashPassword",
                        example: "123456",
                    },
                    hashPassword: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null neu dung password",
                        example: "e10adc3949ba59abbe56e057f20f883e",
                    },
                },
            },
            ProfileCreateUserRequest: {
                type: "object",
                required: ["fullName", "phone"],
                properties: {
                    fullName: { type: "string", example: "Tran Thi B" },
                    phone: { type: "string", example: "0912345678" },
                    email: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "b@example.com",
                    },
                    hashPassword: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: neu bo trong se mac dinh 123456",
                        example: "e10adc3949ba59abbe56e057f20f883e",
                    },
                    birthDate: {
                        type: "string",
                        format: "date-time",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "1999-01-01T00:00:00.000Z",
                    },
                    gender: {
                        type: "string",
                        nullable: true,
                        description:
                            "Nullable: co the null/bo trong; valid: MALE, FEMALE, OTHER, UNKNOWN, ALL",
                        example: "FEMALE",
                    },
                    avatarUrl: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "https://example.com/avatar.png",
                    },
                    province: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "HCM",
                    },
                    district: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "Quan 1",
                    },
                    ward: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "Ben Nghe",
                    },
                    addressDetail: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "12 Ly Tu Trong",
                    },
                    relation: {
                        type: "object",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        properties: {
                            toUserId: { type: "integer", example: 2 },
                            type: {
                                type: "string",
                                description:
                                    "valid: GRANDFATHER_PATERNAL, GRANDFATHER_MATERNAL, GRANDMOTHER_PATERNAL, GRANDMOTHER_MATERNAL, FATHER, MOTHER, SPOUSE_HUSBAND, SPOUSE_WIFE, CHILD, OLDER_BROTHER, OLDER_SISTER, YOUNGER_SIBLING, GRANDCHILD",
                                example: "CHILD",
                            },
                            note: {
                                type: "string",
                                nullable: true,
                                description: "Nullable",
                                example: "Con trai",
                            },
                            createReverse: { type: "boolean", example: true },
                        },
                    },
                },
            },
            ProfileUpdateUserRequest: {
                type: "object",
                properties: {
                    fullName: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "Tran Thi B",
                    },
                    phone: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "0912345678",
                    },
                    email: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "b@example.com",
                    },
                    hashPassword: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "e10adc...",
                    },
                    birthDate: {
                        type: "string",
                        format: "date-time",
                        nullable: true,
                        description: "Nullable",
                        example: "1999-01-01T00:00:00.000Z",
                    },
                    gender: {
                        type: "string",
                        nullable: true,
                        description: "Nullable; valid: MALE, FEMALE, OTHER, UNKNOWN, ALL",
                        example: "FEMALE",
                    },
                    avatarUrl: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "https://...",
                    },
                    province: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "HCM",
                    },
                    district: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "Quan 1",
                    },
                    ward: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "Ben Nghe",
                    },
                    addressDetail: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "12 Ly Tu Trong",
                    },
                },
            },
            MedicalRecordCreateRequest: {
                type: "object",
                required: ["appointmentId", "medicalRecordName", "sid"],
                properties: {
                    userId: {
                        type: "integer",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: 1,
                    },
                    phone: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: "0901234567",
                    },
                    appointmentId: { type: "integer", example: 10 },
                    medicalRecordName: { type: "string", example: "Kham tong quat" },
                    sid: { type: "string", example: "SID-001" },
                    visitDate: {
                        type: "string",
                        format: "date-time",
                        nullable: true,
                        description: "Nullable: neu null thi dung scheduledDate cua appointment",
                        example: "2026-06-01T08:30:00.000Z",
                    },
                    note: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "Ghi chu",
                    },
                    labResults: {
                        type: "array",
                        nullable: true,
                        description: "Nullable",
                        items: {
                            type: "object",
                            properties: {
                                testName: { type: "string", example: "Glucose" },
                                resultValue: {
                                    type: "string",
                                    nullable: true,
                                    description: "Nullable",
                                    example: "5.6",
                                },
                                normalRange: {
                                    type: "string",
                                    nullable: true,
                                    description: "Nullable",
                                    example: "3.9-6.1",
                                },
                                unit: {
                                    type: "string",
                                    nullable: true,
                                    description: "Nullable",
                                    example: "mmol/L",
                                },
                            },
                        },
                    },
                    imagingResults: {
                        type: "array",
                        nullable: true,
                        description: "Nullable",
                        items: {
                            type: "object",
                            properties: {
                                imageUrls: {
                                    type: "array",
                                    items: { type: "string" },
                                    example: ["https://example.com/xray-1.png"],
                                },
                                resultText: {
                                    type: "string",
                                    nullable: true,
                                    description: "Nullable",
                                    example: "Mo ta",
                                },
                                conclusionText: {
                                    type: "string",
                                    nullable: true,
                                    description: "Nullable",
                                    example: "Ket luan",
                                },
                            },
                        },
                    },
                },
            },
            SyncByPhoneRequest: {
                type: "object",
                required: ["phone"],
                properties: {
                    phone: { type: "string", example: "0901234567" },
                    fullName: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "Nguyen Van A",
                    },
                    email: {
                        type: "string",
                        nullable: true,
                        description: "Nullable",
                        example: "a@example.com",
                    },
                    hashPassword: {
                        type: "string",
                        nullable: true,
                        description: "Nullable: neu bo trong se mac dinh 123456",
                        example: "e10adc...",
                    },
                    birthDate: {
                        type: "string",
                        format: "date-time",
                        nullable: true,
                        description: "Nullable",
                    },
                    gender: {
                        type: "string",
                        nullable: true,
                        description: "Nullable; valid: MALE, FEMALE, OTHER, UNKNOWN, ALL",
                        example: "MALE",
                    },
                    avatarUrl: { type: "string", nullable: true, description: "Nullable" },
                    province: { type: "string", nullable: true, description: "Nullable" },
                    district: { type: "string", nullable: true, description: "Nullable" },
                    ward: { type: "string", nullable: true, description: "Nullable" },
                    addressDetail: { type: "string", nullable: true, description: "Nullable" },
                },
            },
            NotificationDeviceRequest: {
                type: "object",
                required: ["userId", "token"],
                properties: {
                    userId: { type: "integer", example: 1 },
                    token: { type: "string", example: "fcm_token_abc" },
                    platform: {
                        type: "string",
                        nullable: true,
                        description:
                            "Nullable: co the null/bo trong; valid: ANDROID, IOS, WEB, UNKNOWN",
                        example: "ANDROID",
                    },
                },
            },
            NotificationTestRequest: {
                type: "object",
                required: ["userId", "title", "body"],
                properties: {
                    userId: { type: "integer", example: 1 },
                    title: { type: "string", example: "Test thong bao" },
                    body: { type: "string", example: "Noi dung thong bao" },
                    type: {
                        type: "string",
                        nullable: true,
                        description:
                            "Nullable: co the null/bo trong; valid: APPOINTMENT_STATUS, APPOINTMENT_PROGRESS, APPOINTMENT_SYNC",
                        example: "APPOINTMENT_STATUS",
                    },
                    data: {
                        type: "object",
                        nullable: true,
                        description: "Nullable: co the null/bo trong",
                        example: { appointmentId: 1, status: "CONFIRMED" },
                    },
                },
            },
        },
    },
    paths: {
        "/api/health": {
            get: {
                tags: ["Health"],
                summary: "Kiem tra server va database",
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                example: {
                                    status: "ok",
                                    message: "Server and database are healthy",
                                    time: "2026-05-28T10:00:00.000Z",
                                },
                            },
                        },
                    },
                    503: {
                        description: "Database is not reachable",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ApiError" },
                            },
                        },
                    },
                },
            },
        },
        "/api/home/banners": {
            get: {
                tags: ["Home"],
                summary: "Danh sach banner",
                responses: {
                    200: {
                        description: "OK",
                        content: {
                            "application/json": {
                                example: {
                                    status: "ok",
                                    data: [
                                        {
                                            id: 1,
                                            imageUrl: "https://...",
                                            targetUrl: "https://...",
                                            createdAt: "2026-05-28T00:00:00.000Z",
                                            updatedAt: "2026-05-28T00:00:00.000Z",
                                        },
                                    ],
                                },
                            },
                        },
                    },
                },
            },
        },
        "/api/services": {
            get: {
                tags: ["Services"],
                summary: "Danh sach dich vu",
                parameters: [
                    {
                        name: "tag",
                        in: "query",
                        schema: { type: "string" },
                        description: "Co the truyen 1 hoac nhieu tag",
                    },
                    {
                        name: "category",
                        in: "query",
                        schema: { type: "string" },
                        description: "1 category",
                    },
                    {
                        name: "includeItems",
                        in: "query",
                        schema: { type: "boolean" },
                        description: "Mac dinh false",
                    },
                ],
                responses: {
                    200: { description: "OK" },
                    400: {
                        description: "Invalid tag/category",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ApiError" },
                            },
                        },
                    },
                },
            },
        },
        "/api/services/search": {
            get: {
                tags: ["Services"],
                summary: "Tim kiem dich vu",
                parameters: [
                    {
                        name: "q",
                        in: "query",
                        required: true,
                        schema: { type: "string" },
                        description: "Tu khoa tim kiem",
                    },
                    {
                        name: "page",
                        in: "query",
                        schema: { type: "integer", default: 1 },
                        description: "Trang",
                    },
                    {
                        name: "limit",
                        in: "query",
                        schema: { type: "integer", default: 10 },
                        description: "So ban ghi tren trang",
                    },
                ],
                responses: {
                    200: { description: "OK" },
                    400: {
                        description: "q is required | invalid pagination",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ApiError" },
                            },
                        },
                    },
                },
            },
        },
        "/api/services/{id}": {
            get: {
                tags: ["Services"],
                summary: "Chi tiet dich vu",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "id must be a number" },
                    404: { description: "service not found" },
                },
            },
        },
        "/api/auth/login": {
            post: {
                tags: ["Auth"],
                summary: "Dang nhap",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/AuthLoginRequest" },
                            example: { phone: "0901234567", password: "123456" },
                        },
                    },
                },
                responses: {
                    200: { description: "OK" },
                    400: { description: "validation error" },
                    401: { description: "invalid credentials" },
                },
            },
        },
        "/api/appointments": {
            post: {
                tags: ["Appointments"],
                summary: "Tao lich kham",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/AppointmentCreateRequest" },
                            example: {
                                userId: 1,
                                phone: "0901234567",
                                serviceId: 2,
                                fullName: "Nguyen Van A",
                                address: "12 Ly Thuong Kiet, Q1",
                                reason: "Dau dau",
                                scheduledDate: "2026-06-01T08:00:00.000Z",
                                timeSlot: "08:00-09:00",
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "OK" },
                    400: { description: "validation error" },
                },
            },
            get: {
                tags: ["Appointments"],
                summary: "Danh sach lich kham",
                parameters: [
                    {
                        name: "userId",
                        in: "query",
                        schema: { type: "integer" },
                        description: "Optional",
                    },
                    {
                        name: "phone",
                        in: "query",
                        schema: { type: "string" },
                        description: "Optional",
                    },
                    {
                        name: "status",
                        in: "query",
                        schema: { type: "string" },
                        description: "Optional",
                    },
                    {
                        name: "from",
                        in: "query",
                        schema: { type: "string", format: "date-time" },
                        description: "Optional",
                    },
                    {
                        name: "to",
                        in: "query",
                        schema: { type: "string", format: "date-time" },
                        description: "Optional",
                    },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "invalid query" },
                },
            },
        },
        "/api/appointments/{id}": {
            get: {
                tags: ["Appointments"],
                summary: "Chi tiet lich kham",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "id must be a number" },
                    404: { description: "appointment not found" },
                },
            },
            patch: {
                tags: ["Appointments"],
                summary: "Cap nhat lich kham",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/AppointmentUpdateRequest" },
                            example: { status: "CONFIRMED" },
                        },
                    },
                },
                responses: {
                    200: { description: "OK" },
                    400: { description: "validation error" },
                },
            },
        },
        "/api/profile/users": {
            post: {
                tags: ["Profile"],
                summary: "Tao profile benh nhan",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/ProfileCreateUserRequest" },
                            example: {
                                fullName: "Tran Thi B",
                                phone: "0912345678",
                                hashPassword: "e10adc3949ba59abbe56e057f20f883e",
                                gender: "FEMALE",
                                relation: {
                                    toUserId: 2,
                                    type: "CHILD",
                                    note: "Con",
                                    createReverse: true,
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "OK" },
                    400: { description: "validation error" },
                    409: { description: "phone already exists" },
                },
            },
        },
        "/api/profile/users/{id}": {
            patch: {
                tags: ["Profile"],
                summary: "Cap nhat profile",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/ProfileUpdateUserRequest" },
                            example: { fullName: "Tran Thi B", gender: "FEMALE" },
                        },
                    },
                },
                responses: {
                    200: { description: "OK" },
                    400: { description: "validation error" },
                    409: { description: "phone already exists" },
                },
            },
            get: {
                tags: ["Profile"],
                summary: "Chi tiet profile",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                    {
                        name: "includeRecords",
                        in: "query",
                        schema: { type: "boolean" },
                        description: "Optional",
                    },
                    {
                        name: "includeResults",
                        in: "query",
                        schema: { type: "boolean" },
                        description: "Optional",
                    },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "id must be a number" },
                    404: { description: "user not found" },
                },
            },
        },
        "/api/profile/users/{id}/family": {
            get: {
                tags: ["Profile"],
                summary: "Danh sach nguoi than",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                    {
                        name: "direction",
                        in: "query",
                        schema: { type: "string" },
                        description: "all|from|to",
                    },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "id must be a number" },
                    404: { description: "user not found" },
                },
            },
        },
        "/api/profile/medical-records": {
            post: {
                tags: ["Profile"],
                summary: "Tao ho so y te",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/MedicalRecordCreateRequest" },
                            example: {
                                appointmentId: 10,
                                medicalRecordName: "Kham tong quat",
                                sid: "SID-001",
                                note: "Ghi chu",
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "OK" },
                    400: { description: "validation error" },
                    404: { description: "appointment or user not found" },
                    409: { description: "medical record already exists" },
                },
            },
            get: {
                tags: ["Profile"],
                summary: "Danh sach ho so y te",
                parameters: [
                    {
                        name: "userId",
                        in: "query",
                        schema: { type: "integer" },
                        description: "Optional",
                    },
                    {
                        name: "phone",
                        in: "query",
                        schema: { type: "string" },
                        description: "Optional",
                    },
                    {
                        name: "includeResults",
                        in: "query",
                        schema: { type: "boolean" },
                        description: "Optional",
                    },
                ],
                responses: { 200: { description: "OK" }, 404: { description: "user not found" } },
            },
        },
        "/api/profile/medical-records/{id}": {
            get: {
                tags: ["Profile"],
                summary: "Chi tiet ho so y te",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "id must be a number" },
                    404: { description: "medical record not found" },
                },
            },
        },
        "/api/profile/sync-by-phone": {
            post: {
                tags: ["Profile"],
                summary: "Dong bo thong tin theo phone",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/SyncByPhoneRequest" },
                            example: { phone: "0901234567", fullName: "Nguyen Van A" },
                        },
                    },
                },
                responses: { 200: { description: "OK" }, 400: { description: "validation error" } },
            },
        },
        "/api/notifications": {
            get: {
                tags: ["Notifications"],
                summary: "Danh sach thong bao",
                parameters: [
                    { name: "userId", in: "query", required: true, schema: { type: "integer" } },
                    { name: "unreadOnly", in: "query", schema: { type: "boolean" } },
                    { name: "limit", in: "query", schema: { type: "integer" } },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "userId is required" },
                },
            },
        },
        "/api/notifications/{id}/read": {
            patch: {
                tags: ["Notifications"],
                summary: "Danh dau da doc",
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "integer" } },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "id must be a number" },
                },
            },
        },
        "/api/notifications/read-all": {
            patch: {
                tags: ["Notifications"],
                summary: "Danh dau da doc tat ca",
                parameters: [
                    { name: "userId", in: "query", required: true, schema: { type: "integer" } },
                ],
                responses: {
                    200: { description: "OK" },
                    400: { description: "userId is required" },
                },
            },
        },
        "/api/notifications/device-token": {
            post: {
                tags: ["Notifications"],
                summary: "Luu device token",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/NotificationDeviceRequest" },
                            example: { userId: 1, token: "fcm_token_abc", platform: "ANDROID" },
                        },
                    },
                },
                responses: { 200: { description: "OK" }, 400: { description: "validation error" } },
            },
        },
        "/api/notifications/test": {
            post: {
                tags: ["Notifications"],
                summary: "Test thong bao",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/NotificationTestRequest" },
                            example: { userId: 1, title: "Test", body: "Noi dung" },
                        },
                    },
                },
                responses: { 200: { description: "OK" }, 400: { description: "validation error" } },
            },
        },
    },
};

module.exports = { swaggerSpec };
