# IE104_Assignment_6_CI_CD

Ứng dụng quản lý công việc (Todo) viết bằng Vite + React, dùng cho bài thực hành CI/CD với GitHub Actions, Vercel và Firebase.

## Chạy trên máy

```bash
npm install
npx playwright install chromium   # lần đầu, cho test E2E
npm run dev                       # http://localhost:5173
```

## Test

| Lệnh | Nội dung |
|---|---|
| `npm test` | Unit test (`src/lib/*.test.js`) và test giao diện (`src/*.test.jsx`) bằng Vitest |
| `npm run test:e2e` | Test E2E (`e2e/*.spec.js`) bằng Playwright, tự build và chạy bản preview ở cổng 4173 |
| `npm run build` | Build production vào `dist/` |

## Cấu trúc

```
src/lib/todo.js      logic danh sách (hàm thuần)
src/lib/storage.js   đọc/ghi localStorage (khóa "todos")
src/App.jsx          giao diện
e2e/                 test Playwright
docs/                hướng dẫn và báo cáo
```
