# Node.js + Postgres + Prisma (Express)

## 1) Yêu cầu

- Node.js 18+ (khuyến nghị 20+)
- Postgres (có thể chạy bằng Docker)

## 2) Cài dependencies

```bash
cd test
npm install
```

## 3) Chuẩn bị Postgres

### Cách A: Chạy Postgres bằng Docker Compose

```bash
docker compose up -d
```

### Cách B: Dùng Postgres có sẵn

Tạo DB và user/password tương ứng, rồi chỉnh `DATABASE_URL`.

## 4) Tạo file môi trường

Tạo file `.env` (copy từ `.env.example`):

```bash
copy .env.example .env
```

Sau đó chỉnh `DATABASE_URL` nếu cần.

## 5) Khởi tạo Prisma + migrate

```bash
npx prisma generate
npx prisma migrate dev --name init
```

## 6) Chạy server

Dev (tự restart):

```bash
npm run dev
```

Prod:

```bash
npm start
```

## 7) Test nhanh API

- `GET http://localhost:3000/api/health`
- `GET http://localhost:3000/api/services/search?q=xet%20nghiem&page=1&limit=10`
- `POST http://localhost:3000/api/users` body JSON: `{ "email": "a@b.com", "name": "A" }`
- `GET http://localhost:3000/api/users`
- `POST http://localhost:3000/api/posts` body JSON: `{ "title": "Hello", "authorId": 1 }`
- `GET http://localhost:3000/api/posts`

## Prisma Studio

```bash
npm run prisma:studio
```

cloudflared tunnel --url http://localhost:3000
