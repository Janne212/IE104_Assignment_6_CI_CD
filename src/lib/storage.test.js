import { describe, it, expect, beforeEach } from 'vitest'
import { STORAGE_KEY, loadTasks, saveTasks } from './storage'

beforeEach(() => localStorage.clear())

describe('storage', () => {
  it('trả về danh sách rỗng khi chưa có dữ liệu', () => {
    expect(loadTasks()).toEqual([])
  })

  it('lưu rồi đọc lại đúng danh sách, dùng khóa todos', () => {
    const tasks = [{ id: 'a', title: 'Mua sữa', done: true }]
    saveTasks(tasks)
    expect(STORAGE_KEY).toBe('todos')
    expect(JSON.parse(localStorage.getItem('todos'))).toEqual(tasks)
    expect(loadTasks()).toEqual(tasks)
  })
})
