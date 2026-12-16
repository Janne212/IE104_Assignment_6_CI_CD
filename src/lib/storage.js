// Đọc/ghi danh sách công việc vào localStorage (khóa 'todos').

export const STORAGE_KEY = 'todos'

// Phần 1: cố ý viết theo cách đơn giản nhất, CHƯA xử lý lỗi.
// Phần mở rộng A sẽ dùng đúng chỗ này để tạo và sửa một lỗi thật (dữ liệu hỏng).
export function loadTasks() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
}

export function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
}
