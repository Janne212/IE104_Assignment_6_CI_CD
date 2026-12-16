# CLAUDE.md — Bài thực hành CI/CD với GitHub Actions, Vercel và Firebase

> Nguồn: `Bài thực hành CI CD GitHub Actions Vercel Firebase (1).docx` (môn IE104, Assignment 6).
> File này tóm tắt **toàn bộ** quy trình, yêu cầu và cách làm để Claude (và sinh viên) bám theo khi làm bài.
> Khi có chỗ mâu thuẫn, tài liệu .docx gốc là chuẩn.

---

## 0. Tóm tắt nhanh

| Mục | Nội dung |
|---|---|
| Hình thức | Bài tập **cá nhân**, mỗi người **một repo GitHub riêng** (nên để **public**) |
| Website | Ứng dụng quản lý công việc (Todo) viết bằng **Vite + React**, chạy hoàn toàn trên trình duyệt, lưu `localStorage` |
| Phần bắt buộc | Phần 1–4: website + test, GitHub Actions, pull request & merge, deploy Vercel |
| Phần mở rộng | A: Firebase **Crashlytics** (theo dõi lỗi); B: Firebase **Analytics** (hành vi người dùng) |
| Thời lượng gợi ý | Phần 1–4 ≈ 150 phút (P1: 60, P2: 30, P3: 30, P4: 30); mở rộng ≈ 60 phút (A: 35, B: 25 + đọc số liệu hôm sau) |
| Nộp | Link repo GitHub + link website production Vercel + `docs/BAO_CAO.md` trong repo, ảnh trong `docs/images/` |

### 5 năng lực cần đạt
1. Viết workflow GitHub Actions chạy **unit test, build và E2E test** cho mỗi pull request.
2. Cấu hình để nhánh `main` **chỉ nhận code đã qua test** (pull request + status check bắt buộc).
3. Deploy lên Vercel, phân biệt **bản preview** (của PR) với **bản production** (của `main`).
4. Giải thích vì sao **test qua mà website vẫn lỗi khi chạy thật**, dùng Crashlytics để phát hiện lỗi đó.
5. Đặt **sự kiện Analytics có chủ đích** và đọc được dữ liệu hành vi người dùng.

### Luồng tổng thể (Hình 1 trong tài liệu)

```
Nhánh tính năng ──► Pull request ──► GitHub Actions (unit, build, E2E) ──► CI xanh?
      ▲                 │   ▲                                               │    │
      │                 │   └──────────── không: sửa code rồi push lại ◄────┘    │ có
      │                 ▼                                                        ▼
      │          Vercel preview                                           Merge vào main
      │        (mỗi PR có link preview)                                          │
      │                                                                          ▼
      │                         Người dùng thật ◄──────────────────── Vercel production
      │                          │           │
      │                          ▼           ▼
      │                    Crashlytics    Analytics
      │                  (lỗi khi chạy)  (hành vi người dùng)
      │                          │
      └──── lỗi mới phát hiện: mở nhánh sửa, quay lại vòng ────┘
```

Một cổng kiểm tra (CI), hai vòng quay lại: CI đỏ → sửa rồi push lại; lỗi ở production → mở nhánh sửa mới và đi lại đúng vòng này.

---

## 1. Chuẩn bị (làm trước buổi học)

- [ ] **Node.js 24 LTS** và **Git** (kiểm tra: `node -v`, `git --version`).
- [ ] Tài khoản **GitHub** (nên đăng ký GitHub Student Developer Pack nếu muốn repo private).
- [ ] Tài khoản **Vercel** gói Hobby (miễn phí), đăng nhập bằng GitHub.
- [ ] Tài khoản **Firebase** (tài khoản Google) — chỉ cần cho phần mở rộng.
- [ ] **Chrome** + tiện ích **Google Analytics Debugger** — chỉ cần cho phần mở rộng B.

> **Lưu ý về repo:** để repo **public** trong tài khoản GitHub cá nhân. Với tài khoản miễn phí, quy tắc bảo vệ nhánh (Phần 3) dễ bị giới hạn trên repo private.

---

## 2. Phần 1 — Xây website Todo kèm test (≈ 60 phút)

### 2.1 Yêu cầu chức năng

| Mã | Chức năng | Quy tắc |
|---|---|---|
| F1 | Thêm công việc | Ô nhập có nhãn **"Tên công việc"**, nút **"Thêm"**. Tên sau khi `trim` phải dài **1–100 ký tự**; sai thì **hiện thông báo lỗi, không thêm** |
| F2 | Đánh dấu hoàn thành | Mỗi việc có **checkbox gắn nhãn bằng chính tên việc** |
| F3 | Xóa công việc | Mỗi việc có nút **"Xóa"** |
| F4 | Lọc | Ba nút: **"Tất cả"**, **"Chưa xong"**, **"Đã xong"** |
| F5 | Đếm việc còn lại | Hiện dòng **"Còn N việc"** |
| F6 | Lưu trữ | Tải lại trang vẫn còn danh sách (lưu `localStorage`, khóa **`todos`**) |

> ⚠️ **Nhãn và tên nút phải đúng y như bảng** (kể cả dấu tiếng Việt), vì test giao diện và E2E tìm phần tử theo nhãn/role — như người dùng thật nhìn thấy.

### 2.2 Khởi tạo dự án

```bash
npm create vite@latest todo-app -- --template react
cd todo-app
npm install
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test
npx playwright install chromium
```

Scripts trong `package.json`:

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "test": "vitest run",
  "test:e2e": "playwright test"
}
```

`vite.config.js` — cấu hình Vitest, **loại thư mục `e2e/`** để Vitest không chạy nhầm test Playwright:

```js
import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
```

`src/setupTests.js` chỉ một dòng:

```js
import '@testing-library/jest-dom/vitest'
```

`playwright.config.js` — Playwright tự build và bật website trước khi test:

```js
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
})
```

### 2.3 Tách logic khỏi giao diện

- Toàn bộ logic danh sách đặt trong **`src/lib/todo.js`** dưới dạng **hàm thuần** (nhận dữ liệu, trả dữ liệu mới; không đụng giao diện hay `localStorage`) để unit test nhanh, chính xác.
- Hàm gợi ý: `createTask(title)`, `toggleTask(tasks, id)`, `removeTask(tasks, id)`, `filterTasks(tasks, filter)`, `countRemaining(tasks)`.
  - `createTask` **ném lỗi** khi tên không hợp lệ (test mẫu dùng `toThrow()`), trả về object có `title` đã trim.
- Thêm `loadTasks()` đọc dữ liệu đã lưu. **Ở Phần 1 cố ý viết đơn giản nhất, CHƯA xử lý lỗi**:
  ```js
  JSON.parse(localStorage.getItem('todos') ?? '[]')
  ```
  → Phần mở rộng A sẽ dùng đúng chỗ này để tạo một lỗi thật. **Không "sửa trước"** ở Phần 1.

### 2.4 Test tối thiểu

| Mức | Vị trí | Số lượng | Kiểm tra |
|---|---|---|---|
| Unit | `src/lib/*.test.js` | **≥ 6** | Các hàm trong `todo.js`, có **giá trị biên 0, 1, 100, 101 ký tự** |
| Giao diện (integration) | `src/*.test.jsx` | **≥ 3** | Render `App`, thao tác như người dùng, kiểm tra kết quả trên màn hình |
| E2E | `e2e/*.spec.js` | **≥ 2** | Trình duyệt thật: thêm → hoàn thành → lọc; **tải lại trang vẫn còn dữ liệu** |

Mẫu (tự viết các test còn lại):

```js
// src/lib/todo.test.js — unit
import { describe, it, expect } from 'vitest'
import { createTask } from './todo'

describe('createTask', () => {
  it('từ chối tên chỉ có khoảng trắng', () => {
    expect(() => createTask('   ')).toThrow()
  })
  it('chấp nhận tên đúng 100 ký tự', () => {
    expect(createTask('a'.repeat(100)).title).toHaveLength(100)
  })
})
```

```jsx
// src/App.test.jsx — giao diện
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { it, expect, beforeEach } from 'vitest'
import App from './App'

beforeEach(() => localStorage.clear())

it('thêm việc mới và cập nhật bộ đếm', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText('Tên công việc'), 'Mua sữa')
  await user.click(screen.getByRole('button', { name: 'Thêm' }))
  expect(screen.getByText('Mua sữa')).toBeInTheDocument()
  expect(screen.getByText('Còn 1 việc')).toBeInTheDocument()
})
```

```js
// e2e/todo.spec.js — E2E
import { test, expect } from '@playwright/test'

test('thêm rồi hoàn thành một việc', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Tên công việc').fill('Nộp báo cáo')
  await page.getByRole('button', { name: 'Thêm' }).click()
  await page.getByRole('checkbox', { name: 'Nộp báo cáo' }).check()
  await expect(page.getByText('Còn 0 việc')).toBeVisible()
})
```

### ✅ Điểm kiểm tra Phần 1
`npm test` và `npm run test:e2e` chạy trên máy **tất cả xanh** → commit và push lên `main` **lần đầu** (lần duy nhất được push thẳng lên main).

---

## 3. Phần 2 — GitHub Actions chạy test tự động (≈ 30 phút)

Tạo **`.github/workflows/ci.yml`**:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  unit-and-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build

  e2e:
    needs: unit-and-build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e
```

### Các điểm cần hiểu (sẽ bị hỏi khi vấn đáp)
- **`on`** quyết định khi nào workflow chạy: mọi pull request, và mỗi lần `main` thay đổi (push).
- **`npm ci`** cài đúng phiên bản trong `package-lock.json` → **phải commit `package-lock.json`**.
- **`needs: unit-and-build`**: E2E chỉ chạy khi unit test và build đã qua. E2E chậm nhất nên để sau cùng. (Bỏ `needs` → hai job chạy song song, E2E vẫn chạy dù unit/build đỏ, tốn tài nguyên.)
- **Tên job** (`unit-and-build`, `e2e`) chính là **tên status check** sẽ chọn ở Phần 3 → không đổi tên tùy tiện.
- Nếu GitHub báo phiên bản action cũ, dùng phiên bản mới nhất ghi trên trang `actions/checkout` và `actions/setup-node`.

### Thực nghiệm Phần 2
1. Push file workflow lên `main`, mở tab **Actions**, xem cả hai job chạy xanh.
2. Tạo nhánh **`thu-loi`**, sửa một test cho sai (ví dụ `"Còn 1 việc"` → `"Còn 2 việc"`), push và mở pull request.
3. Quan sát **dấu đỏ** trên PR, mở log tìm đúng dòng test thất bại. **Chụp màn hình** cho báo cáo, rồi **đóng** (không merge) PR này.

---

## 4. Phần 3 — Pull request, bảo vệ nhánh main và merge (≈ 30 phút)

Từ phần này **không ai được push thẳng lên `main`**. Mọi thay đổi đi qua PR và chỉ merge khi CI xanh.

### 4.1 Cấu hình bảo vệ nhánh
**Settings → Branches** (hoặc **Settings → Rules → Rulesets**), tạo quy tắc cho `main`:
- [ ] **Require a pull request before merging**. Số người duyệt bắt buộc = **0** (GitHub không cho tác giả tự duyệt PR của mình).
- [ ] **Require status checks to pass**, chọn **`unit-and-build`** và **`e2e`**. (Hai tên chỉ hiện ra sau khi workflow đã chạy ít nhất một lần — Phần 2.)
- [ ] **Require branches to be up to date before merging**.

### 4.2 Quy trình làm việc
1. Chia bài thành **≥ 3 chức năng nhỏ**, mỗi chức năng một nhánh riêng, ví dụ F4 Lọc: `git checkout -b feature/loc-cong-viec`.
2. Viết code **kèm test** cho chức năng đó, push nhánh và mở PR vào `main`.
3. **Tự review**: viết mô tả PR (thay đổi gì, test nào kiểm tra nó), đọc lại tab **Files changed**.
4. Chờ CI xanh → **Merge** → **xóa nhánh** sau khi merge.

### Thực nghiệm Phần 3
- Thử **push thẳng lên `main`** và ghi lại thông báo GitHub trả về.
- Mở một PR có **test đỏ**, **chụp màn hình nút merge bị khóa**.
- Repo phải có **≥ 3 pull request đã merge** — giảng viên kiểm tra lịch sử repo.

---

## 5. Phần 4 — Deploy lên Vercel (≈ 30 phút)

### 5.1 Các bước
1. Đăng nhập Vercel bằng GitHub → **Add New → Project** → chọn repo.
2. Vercel tự nhận dự án Vite; giữ nguyên build command **`npm run build`**, output **`dist`**. Bấm **Deploy**.
3. Mở link `*.vercel.app`, thử thêm vài việc.
4. **Settings → Git**: kiểm tra **Production Branch = `main`**.

### 5.2 Hai loại deploy

| Loại | Khi nào có | Ai dùng |
|---|---|---|
| **Preview** | Mỗi lần push lên nhánh khác `main` và mỗi PR; mỗi bản có link riêng | Bạn mở để kiểm tra thay đổi chạy thật **trước khi merge** |
| **Production** | Mỗi lần `main` thay đổi (sau khi merge) | **Người dùng thật** |

> Vì `main` chỉ nhận code đã qua CI (Phần 3), production luôn là code đã qua test. **GitHub Actions là cổng chặn, merge là cửa, Vercel là đường ra người dùng.**

### Thực nghiệm Phần 4
- Mở PR **đổi tiêu đề trang**. Tìm link preview Vercel ngay trong PR, so sánh với production.
- Merge PR, **đo thời gian** từ lúc bấm merge đến lúc production đổi tiêu đề. Ghi **con số thật** vào báo cáo.

---

## 6. Phần mở rộng A — Firebase Crashlytics theo dõi lỗi (≈ 35 phút)

Test chỉ bắt lỗi bạn đã nghĩ tới. Crashlytics ghi lại lỗi người dùng gặp khi chạy thật, kèm phiên bản code.

> **Crash** = lỗi không được bắt làm chương trình dừng. Với React, lỗi ném ra lúc render mà không bắt sẽ gỡ cả giao diện → **trang trắng**. **Lỗi đã bắt (handled)** không làm dừng trang, nhưng vẫn có thể chủ động gửi về Crashlytics.

### Điều kiện
- Crashlytics cho web đang ở **preview**: nếu màn hình khác hướng dẫn, làm theo tài liệu chính thức (mục Nguồn tham khảo).
- Project Firebase phải ở **gói Blaze** và người cài phải có quyền **Owner**. Không gắn được thanh toán → báo giảng viên để dùng project chung của lớp. Nếu tự nâng cấp, **đặt cảnh báo ngân sách ngay**.

### Bước 1: tạo project và lấy cấu hình
1. Firebase console → tạo project (**bật Google Analytics** để dùng cho Phần B) → thêm **Web app**.
2. Chép cấu hình: `apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId, measurementId`.
3. Trên máy: lưu vào **`.env.local`** với tên `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`. **Không commit file này** (template Vite đã có `*.local` trong `.gitignore` — kiểm tra lại).
4. Trên Vercel: **Settings → Environment Variables**, thêm đúng các biến đó cho **Production và Preview**, rồi **deploy lại** (biến mới chỉ có hiệu lực ở lần build sau).
5. Firebase console → **DevOps & Engagement → Crashlytics** → chọn web app → **Set up Crashlytics**.

### Bước 2: thêm vào code

```bash
npm install firebase
```

```js
// src/lib/firebase.js
import { initializeApp, getApps, getApp } from '@firebase/app'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

// Không có cấu hình (khi chạy test, khi chạy trên GitHub Actions) thì không bật Firebase
export const app = config.apiKey
  ? (getApps().length === 0 ? initializeApp(config) : getApp())
  : null
```

```jsx
// src/App.jsx — thêm vào đầu phần giao diện
import { FirebaseCrashlytics } from '@firebase/crashlytics/react'
import { app } from './lib/firebase'

// ... trong phần return của App:
{app && (
  <FirebaseCrashlytics
    firebaseApp={app}
    crashlyticsOptions={{ appVersion: import.meta.env.VITE_APP_VERSION }}
  />
)}
```

Gắn **phiên bản = mã commit** để biết lỗi thuộc bản deploy nào. Thêm `define` vào **cùng object `defineConfig`** trong `vite.config.js` (Vercel tự cung cấp `VERCEL_GIT_COMMIT_SHA` lúc build):

```js
define: {
  'import.meta.env.VITE_APP_VERSION': JSON.stringify(
    (process.env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 7)
  ),
},
```

> ⚠️ **QUAN TRỌNG:** điều kiện **`app &&`** bắt buộc — GitHub Actions không có biến môi trường Firebase, nên test/E2E chạy mà không gửi dữ liệu lên Firebase. Đưa thay đổi này vào **qua pull request** như Phần 3.

### Thực nghiệm 1: lỗi thử
- Thêm nút **"Gây lỗi thử"**, **chỉ hiện khi URL có `?debug=1`**; bấm thì ném lỗi:
  ```js
  function handleTestCrash() {
    throw new Error('Lỗi thử Crashlytics')
  }
  ```
- Mở production với `?debug=1`, bấm nút, vào Crashlytics dashboard → bảng **Issues** (thường sau vài phút). **Ghi lại thời gian chờ thực tế.**

### Thực nghiệm 2: lỗi thật mà test không bắt được (phần quan trọng nhất)
`JSON.parse` dữ liệu `localStorage` không kiểm tra → dữ liệu hỏng làm sập trang, trong khi **mọi test vẫn xanh** (không test nào tạo dữ liệu hỏng).

1. Mở production → **F12 → Application → Local Storage**, sửa giá trị khóa `todos` thành `{hỏng`.
2. Tải lại trang → quan sát **trang trắng**.
3. Vào Crashlytics, tìm issue mới: đọc **thông báo lỗi, phiên bản (mã commit), trình duyệt**. Chụp màn hình.
4. Sửa code: bọc phần đọc dữ liệu trong `try/catch`, lỗi thì trả danh sách rỗng và **chủ động báo lỗi đã bắt**:
   ```js
   import { getCrashlytics, recordError } from '@firebase/crashlytics'
   import { app } from './firebase'

   export function loadTasks() {
     try {
       return JSON.parse(localStorage.getItem('todos') ?? '[]')
     } catch (err) {
       if (app) recordError(getCrashlytics(app), err)
       return []
     }
   }
   ```
5. Viết **test hồi quy**: unit test đặt `localStorage` thành dữ liệu hỏng và kiểm tra `loadTasks()` trả về `[]` (chứng minh lỗi không quay lại).
6. Đưa bản sửa qua đủ vòng: **PR → CI xanh → merge → Vercel deploy**. Lặp lại bước 1–2 trên bản mới: trang không còn trắng, Crashlytics nhận **lỗi đã bắt** thay vì crash.

### ✅ Báo cáo Phần A phải trả lời
- Vì sao test ở Phần 1 không phát hiện lỗi này?
- Nhờ thông tin nào trên Crashlytics bạn biết bản sửa đã có hiệu lực? (gợi ý: mã phiên bản/commit mới, loại lỗi chuyển từ crash sang handled)

---

## 7. Phần mở rộng B — Firebase Analytics (≈ 25 phút + đọc số liệu hôm sau)

Crashlytics trả lời "website hỏng ở đâu"; Analytics trả lời "người dùng thực sự dùng website thế nào".

### Bước 1: thêm vào code
Dùng lại `src/lib/firebase.js` (cần `measurementId`). Tạo **`src/lib/analytics.js`**:

```js
import { getAnalytics, isSupported, logEvent } from 'firebase/analytics'
import { app } from './firebase'

let analytics = null
if (app) {
  isSupported().then((ok) => {
    if (ok) analytics = getAnalytics(app)
  })
}

export function track(name, params) {
  if (analytics) logEvent(analytics, name, params)
}
```

Gọi `track(...)` đúng chỗ người dùng thao tác. **Bộ sự kiện tối thiểu:**

| Sự kiện | Gọi khi | Tham số |
|---|---|---|
| `add_task` | Thêm việc thành công | `title_length` (số ký tự) |
| `task_invalid` | Nhập tên sai quy tắc | `reason`: `empty` hoặc `too_long` |
| `complete_task` | Đánh dấu hoàn thành | — |
| `delete_task` | Xóa việc | `was_done` (`true`/`false`) |
| `change_filter` | Đổi bộ lọc | `filter`: `all`, `active`, `done` |

> ⚠️ **QUAN TRỌNG:** **Không gửi nội dung công việc hay bất kỳ thông tin cá nhân nào** — chỉ gửi con số và mã phân loại. Analytics tự ghi lượt xem trang, phiên truy cập mà không cần code.

### Bước 2: kiểm tra sự kiện đã gửi
1. Bật tiện ích **Google Analytics Debugger** trên Chrome, mở production, tải lại trang.
2. Firebase console → **Analytics → DebugView**, chọn đúng thiết bị, thao tác và xem sự kiện hiện gần như tức thì.
3. Muốn tham số (`filter`, `reason`...) xuất hiện trong báo cáo → khai báo ở **Analytics → Custom definitions**.
4. Không thấy sự kiện → **tắt trình chặn quảng cáo**.

### Thực nghiệm: đọc hành vi người dùng
- Mời **≥ 5 người khác** dùng website trong 5 phút, **không hướng dẫn trước**.
- Báo cáo sự kiện cập nhật vài lần/ngày, không tức thì → **đọc số liệu vào hôm sau**.
- Rút ra **3 nhận xét có con số thật**, ví dụ: tỉ lệ `complete_task / add_task`; bộ lọc dùng nhiều nhất; `task_invalid` bao nhiêu lần, lý do nào nhiều hơn.
- Mỗi nhận xét → **một đề xuất thay đổi** (vd: nhiều `too_long` → giới hạn 100 ký tự quá chặt, hoặc cần đếm ký tự khi gõ).

> ⚠️ **Không được tự điền số liệu.** Chưa đủ dữ liệu thì ghi rõ số người đã dùng và số sự kiện thu được.

---

## 8. Báo cáo và nộp bài

Nộp **2 link** (repo GitHub + website production Vercel) và file **`docs/BAO_CAO.md`** trong repo. Mọi ảnh đặt trong **`docs/images/`**.

### Nội dung `BAO_CAO.md`

| Mục | Cần có |
|---|---|
| Thông tin | Họ tên, MSSV, link repo, link website production |
| Phần 1 | Số lượng test từng mức; ảnh chạy `npm test` và `npm run test:e2e` |
| Phần 2 | Ảnh workflow xanh; ảnh PR bị CI báo đỏ kèm dòng log chỉ ra test sai |
| Phần 3 | Ảnh cấu hình bảo vệ nhánh; thông báo khi push thẳng lên main; danh sách PR đã merge (≥ 3) |
| Phần 4 | Link một bản preview và bản production; thời gian đo được từ merge đến production cập nhật |
| Mở rộng A | Ảnh lỗi thử; ảnh issue crash từ dữ liệu hỏng (có mã phiên bản); link PR sửa lỗi kèm test hồi quy; ảnh lỗi đã bắt sau khi sửa; trả lời 2 câu hỏi cuối Phần A |
| Mở rộng B | Ảnh DebugView có sự kiện của bạn; bảng số liệu thật; 3 nhận xét và 3 đề xuất |

### Trình bày và vấn đáp
Demo trực tiếp **một vòng đầy đủ**: thay đổi nhỏ → mở PR → CI chạy → merge → production cập nhật. Sau đó trả lời câu hỏi. Chuẩn bị:

| Câu hỏi | Ý trả lời chính |
|---|---|
| Dòng nào trong `ci.yml` quyết định khi nào workflow chạy? Bỏ `needs` thì sao? | Khối `on:` (pull_request + push lên main). Bỏ `needs` → `e2e` chạy song song, không chờ, vẫn chạy dù unit/build đỏ |
| Vì sao dùng `npm ci` thay `npm install` trên Actions? | Cài đúng theo `package-lock.json`, tái lập được, nhanh, không sửa lock file; lệch lock → báo lỗi |
| Preview khác production thế nào, ai dùng bản nào? | Preview: mỗi nhánh/PR một link, cho dev kiểm tra trước merge. Production: từ `main`, cho người dùng thật |
| CI đỏ mà vẫn merge được thì cấu hình nào sai? | Chưa bật/chưa chọn required status checks (`unit-and-build`, `e2e`), hoặc chưa bật yêu cầu PR, hoặc rule chưa áp cho `main` / bị bypass |
| Vì sao test xanh mà website vẫn crash? Crashlytics cho biết gì? | Test chỉ phủ trường hợp đã nghĩ tới (không có test dữ liệu hỏng). Crashlytics cho thông báo lỗi, stack, phiên bản (commit), trình duyệt, số lần/người bị |
| Crash khác lỗi đã bắt (handled)? | Crash: không bắt, dừng chương trình (trang trắng). Handled: đã `catch`, trang vẫn chạy, chủ động `recordError` để biết |
| Vì sao không gửi tên công việc lên Analytics? | Có thể chứa thông tin cá nhân/nhạy cảm; quyền riêng tư; Analytics chỉ cần số liệu và mã phân loại |

> ⚠️ **Số liệu, ảnh chụp, kết quả phải là của chính mình và là thật**; không tự điền hay chép của người khác.

---

## 9. Quy tắc cho Claude khi hỗ trợ bài này

1. **Đúng nhãn UI tiếng Việt** ở mục 2.1 — test phụ thuộc vào chúng.
2. **Giữ logic thuần** trong `src/lib/todo.js`; `localStorage` chỉ đụng tới qua `loadTasks`/hàm lưu.
3. **Phần 1 không xử lý lỗi `loadTasks`** — để dành cho Thực nghiệm 2 Phần A.
4. Mọi tích hợp Firebase phải được **bảo vệ bởi `app` khác null** để CI/test không gọi Firebase.
5. **Không commit `.env.local`** hay bất kỳ khóa nào; biến môi trường đặt trên Vercel.
6. Sau Phần 3: **mọi thay đổi qua nhánh + PR**, không đề xuất push thẳng lên `main`. Tên nhánh dạng `feature/...`, `fix/...`.
7. **Không đổi tên job** `unit-and-build`, `e2e` (là tên status check bắt buộc).
8. Analytics: **không gửi nội dung công việc/PII**, chỉ số và mã phân loại theo bảng sự kiện.
9. **Không bịa số liệu, ảnh hay kết quả** trong `BAO_CAO.md` — để trống/ghi chú chỗ sinh viên phải tự điền.
10. Đủ số lượng test tối thiểu: unit ≥ 6 (có biên 0/1/100/101), giao diện ≥ 3, E2E ≥ 2 (có test reload giữ dữ liệu); thêm test hồi quy `loadTasks` khi làm Phần A.

### Checklist tiến độ
- [ ] Chuẩn bị công cụ & tài khoản
- [ ] P1: App Todo F1–F6 + test đủ 3 mức, xanh trên máy, push main lần đầu
- [ ] P2: `ci.yml` chạy xanh; thực nghiệm nhánh `thu-loi` đỏ (chụp ảnh, đóng PR)
- [ ] P3: Branch protection; thử push thẳng main; PR đỏ bị khóa merge; ≥ 3 PR đã merge
- [ ] P4: Vercel production + preview; đo thời gian merge → production
- [ ] A: Firebase + Crashlytics; lỗi thử; crash dữ liệu hỏng; PR sửa + test hồi quy; lỗi handled
- [ ] B: Analytics + 5 sự kiện; DebugView; ≥ 5 người dùng; 3 nhận xét + 3 đề xuất
- [ ] `docs/BAO_CAO.md` + `docs/images/`; nộp link repo + link production

---

## 10. Nguồn tham khảo
- Firebase: Get started with Crashlytics for Web — https://firebase.google.com/docs/crashlytics/web/get-started
- Firebase: Log events (Web) — https://firebase.google.com/docs/analytics/web/events
- Firebase: DebugView — https://firebase.google.com/docs/analytics/debugview
- Vite: Deploying a static site — Vercel — https://vite.dev/guide/static-deploy.html
