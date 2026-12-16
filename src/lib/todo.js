// Logic xử lý danh sách công việc — toàn bộ là hàm thuần:
// nhận dữ liệu, trả dữ liệu mới, không đụng tới giao diện hay localStorage.

export const MAX_TITLE_LENGTH = 100

export const FILTERS = {
  all: 'all',
  active: 'active',
  done: 'done',
}

// Trả về null nếu tên hợp lệ, ngược lại trả mã lý do: 'empty' | 'too_long'
export function validateTitle(title) {
  const trimmed = String(title ?? '').trim()
  if (trimmed.length === 0) return 'empty'
  if (trimmed.length > MAX_TITLE_LENGTH) return 'too_long'
  return null
}

export class InvalidTitleError extends Error {
  constructor(reason) {
    super(
      reason === 'empty'
        ? 'Tên công việc không được để trống'
        : `Tên công việc tối đa ${MAX_TITLE_LENGTH} ký tự`,
    )
    this.name = 'InvalidTitleError'
    this.reason = reason
  }
}

let fallbackId = 0
function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  fallbackId += 1
  return `${Date.now()}-${fallbackId}`
}

export function createTask(title) {
  const reason = validateTitle(title)
  if (reason) throw new InvalidTitleError(reason)
  return { id: newId(), title: String(title).trim(), done: false }
}

export function addTask(tasks, title) {
  return [...tasks, createTask(title)]
}

export function toggleTask(tasks, id) {
  return tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
}

export function removeTask(tasks, id) {
  return tasks.filter((task) => task.id !== id)
}

export function filterTasks(tasks, filter) {
  if (filter === FILTERS.active) return tasks.filter((task) => !task.done)
  if (filter === FILTERS.done) return tasks.filter((task) => task.done)
  return tasks
}

export function countRemaining(tasks) {
  return tasks.filter((task) => !task.done).length
}
