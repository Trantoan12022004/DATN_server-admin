# Huong dan thong bao (In-app + FCM)

Tai lieu nay huong dan cau hinh va test thong bao cho backend.

## 1) Cau hinh FCM HTTP v1

### 1.1 Tao service account key

1. Vao Firebase Console > Project settings > Cloud Messaging.
2. Bam "Manage Service Accounts".
3. Chon service account (firebase-adminsdk-...).
4. Tab Keys > Add Key > Create new key > JSON.
5. Tai file JSON ve may.

### 1.2 Dat file key vao du an

- Tao thu muc `secrets/` (da co neu ban tao).
- Dat file: `secrets/fcm-service-account.json`.
- Khong commit file nay len Git.

### 1.3 Cau hinh .env

Them cac bien moi:

```
FCM_PROJECT_ID=datn-xxxxx
FCM_SERVICE_ACCOUNT_PATH=./secrets/fcm-service-account.json
```

### 1.4 Cai thu vien

```
npm install google-auth-library
```

### 1.5 Chay server

```
npm run dev
```

## 2) API thong bao

### 2.1 Dang ky FCM token

- POST /api/notifications/device-token
- Body:

```
{
  "userId": 1,
  "token": "FCM_DEVICE_TOKEN",
  "platform": "ANDROID"
}
```

- Response (vi du):

```
{
  "status": "ok",
  "data": {
    "id": 1,
    "userId": 1,
    "token": "FCM_DEVICE_TOKEN",
    "platform": "ANDROID",
    "createdAt": "2026-05-25T10:20:30.000Z",
    "lastUsedAt": "2026-05-25T10:20:30.000Z"
  }
}
```

### 2.2 Lay danh sach thong bao

- GET /api/notifications?userId=2&unreadOnly=true&limit=20
- Response (vi du):

```
{
  "status": "ok",
  "data": [
    {
      "id": 10,
      "userId": 1,
      "title": "Dat lich kham thanh cong",
      "body": "Lich kham vao 30/05/2026 (09:00 - 09:30)",
      "type": "APPOINTMENT_STATUS",
      "data": {
        "appointmentId": 5,
        "status": "PENDING"
      },
      "isRead": false,
      "createdAt": "2026-05-25T10:30:00.000Z"
    }
  ]
}
```

### 2.3 Danh dau 1 thong bao da doc

- PATCH /api/notifications/:id/read
- Response (vi du):

```
{
  "status": "ok",
  "data": {
    "id": 10,
    "userId": 1,
    "title": "Dat lich kham thanh cong",
    "body": "Lich kham vao 30/05/2026 (09:00 - 09:30)",
    "type": "APPOINTMENT_STATUS",
    "data": {
      "appointmentId": 5,
      "status": "PENDING"
    },
    "isRead": true,
    "createdAt": "2026-05-25T10:30:00.000Z"
  }
}
```

### 2.4 Danh dau tat ca da doc

- PATCH /api/notifications/read-all?userId=1
- Response (vi du):

```
{
  "status": "ok",
  "data": {
    "updated": 3
  }
}
```

## 3) Thong bao tu dong duoc tao

1. Tao lich kham:
    - POST /api/appointments
    - Tao thong bao "Dat lich kham thanh cong"

2. Cap nhat trang thai lich kham:
    - PATCH /api/appointments/:id
    - Tao thong bao "Cap nhat trang thai lich kham"

3. Dong bo qua so dien thoai:
    - POST /api/profile/sync-by-phone
    - Tao thong bao "Dong bo lich kham thanh cong"

## 4) Test nhanh (Postman)

1. Tao lich kham:

```
POST http://localhost:3000/api/appointments
{
  "userId": 1,
  "fullName": "Test",
  "phone": "0901001001",
  "scheduledDate": "2026-05-30",
  "timeSlot": "09:00 - 09:30",
  "address": "HN"
}
```

2. Kiem tra thong bao:

```
GET http://localhost:3000/api/notifications?userId=1
```

3. Cap nhat trang thai:

```
PATCH http://localhost:3000/api/appointments/1
{
  "status": "CONFIRMED"
}
```

4. Dang ky FCM token:

```
POST http://localhost:3000/api/notifications/device-token
{
  "userId": 1,
  "token": "FCM_DEVICE_TOKEN",
  "platform": "ANDROID"
}
```

## 5) Luu y

- FCM token phai la token that tu app mobile.
- Neu khong co token, thong bao van luu trong DB (in-app), nhung khong co push.
- Neu push khong ve, kiem tra .env va log server.


## API chatbot
Tạo 1 threads mới (tiltle được lấy bắng những kí tự đầu của câu hỏi đầu tiên của mỗi cuộc trò chuyện)
/api/chatbot/threads

req
{
  "userId": 2,
  "title": "Hoi ve suc khoe"
}

res
{
    "status": "ok",
    "data": {
        "id": 2,
        "userId": 2,
        "title": "Hoi ve suc khoe",
        "createdAt": "2026-06-03T08:58:55.832Z",
        "updatedAt": "2026-06-03T08:58:55.832Z"
    }
}

Tạo 1 câu hỏi
/api/chatbot/messages
req
{
  "userId": 2,
  "threadId": 2,
  "message": "Toi bi nhuc dau co nen lo khong?"
}
res
{
    "status": "ok",
    "data": {
        "thread": {
            "id": 2,
            "userId": 2,
            "title": "Hoi ve suc khoe",
            "createdAt": "2026-06-03T08:58:55.832Z",
            "updatedAt": "2026-06-03T08:58:55.832Z"
        },
        "userMessage": {
            "id": 12,
            "threadId": 2,
            "role": "USER",
            "content": "Toi bi nhuc dau co nen lo khong?",
            "createdAt": "2026-06-03T09:09:16.184Z"
        },
        "assistantMessage": {
            "id": 13,
            "threadId": 2,
            "role": "ASSISTANT",
            "content": "Thường thì nhức đầu không đáng lo bạn nhé.\n\nNếu đau dữ dội, kéo dài, hoặc kèm các triệu chứng bất thường như sốt cao, nôn ói, nhìn mờ, yếu liệt... thì bạn nên đi khám bác sĩ để được kiểm tra nhé.",
            "createdAt": "2026-06-03T09:09:20.356Z"
        }
    }
}

Lấy lịch sử phân trang
/api/chatbot/threads/1/messages?userId=1&page=1&pageSize=20

{
    "status": "ok",
    "data": [
        {
            "id": 8,
            "threadId": 1,
            "role": "USER",
            "content": "Khi người yêu tôi đến chu kì kinh nguyệt thì nên uống loại nước nào",
            "createdAt": "2026-06-02T09:38:58.585Z"
        },
        {
            "id": 9,
            "threadId": 1,
            "role": "ASSISTANT",
            "content": "Chào bạn! Khi người yêu bạn đến chu kỳ, những loại nước sau rất tốt để giúp cô ấy dễ chịu hơn:\n\n*   **Nước lọc/nước ấm:** Giúp cơ thể đủ nước, giảm đầy hơi.\n*   **Trà gừng:** Giảm đau bụng kinh, làm ấm cơ thể.\n*   **Trà hoa cúc/bạc hà:** Giúp thư giãn, giảm căng thẳng và đầy hơi.\n*   **Nước dừa:** Bổ sung điện giải, giảm mệt mỏi.\n*   **Sinh tố rau củ quả:** Giàu vitamin và khoáng chất, cung cấp năng lượng.\n\nChúc cô ấy luôn khỏe và thoải mái nhé!",
            "createdAt": "2026-06-02T09:39:05.967Z"
        },
        {
            "id": 10,
            "threadId": 1,
            "role": "USER",
            "content": "Khi người yêu tôi đến chu kì kinh nguyệt thì ăn món gì",
            "createdAt": "2026-06-03T08:47:01.552Z"
        },
        {
            "id": 11,
            "threadId": 1,
            "role": "ASSISTANT",
            "content": "Chào bạn! Khi người yêu bạn đến chu kỳ, những món ăn sau rất tốt để giúp cô ấy dễ chịu hơn:\n\n*   **Thực phẩm giàu sắt:** Thịt đỏ, rau bina, đậu lăng, súp lơ xanh (giúp bù đắp lượng sắt mất đi, giảm mệt mỏi).\n*   **Thực phẩm giàu magie:** Socola đen, các loại hạt, chuối, bơ (giúp giảm chuột rút, thư giãn cơ).\n*   **Thực phẩm giàu Omega-3:** Cá hồi, cá thu, hạt chia, quả óc chó (giúp giảm viêm, giảm đau).\n*   **Rau xanh và trái cây:** Cung cấp vitamin, khoáng chất và chất xơ.\n*   **Ngũ cốc nguyên hạt:** Gạo lứt, yến mạch (cung cấp năng lượng bền vững).\n*   **Các món ăn ấm nóng:** Súp, cháo, canh (dễ tiêu hóa và tạo cảm giác dễ chịu).\n\nTránh đồ ăn quá mặn, nhiều đường, nhiều dầu mỡ và cafein để giảm đầy hơi, khó chịu nhé. Chúc cô ấy luôn khỏe!",
            "createdAt": "2026-06-03T08:47:05.912Z"
        }
    ],
    "paging": {
        "page": 1,
        "pageSize": 10,
        "total": 4,
        "totalPages": 1
    }
}
Xóa thread
/api/chatbot/threads/1?userId=1

req
{
    "status": "ok",
    "data": {
        "deleted": true
    }
}
