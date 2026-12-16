import { describe, it, expect } from 'vitest'
import {
  InvalidTitleError,
  addTask,
  countRemaining,
  createTask,
  filterTasks,
  removeTask,
  toggleTask,
  validateTitle,
} from './todo'

const sample = () => [
  { id: 'a', title: 'Mua sữa', done: false },
  { id: 'b', title: 'Nộp báo cáo', done: true },
  { id: 'c', title: 'Tập thể dục', done: false },
]

describe('createTask', () => {
  it('từ chối tên rỗng (0 ký tự)', () => {
    expect(() => createTask('')).toThrow(InvalidTitleError)
  })

  it('từ chối tên chỉ có khoảng trắng', () => {
    expect(() => createTask('   ')).toThrow()
  })

  it('chấp nhận tên 1 ký tự', () => {
    expect(createTask('a').title).toBe('a')
  })

  it('chấp nhận tên đúng 100 ký tự', () => {
    expect(createTask('a'.repeat(100)).title).toHaveLength(100)
  })

  it('từ chối tên 101 ký tự', () => {
    expect(() => createTask('a'.repeat(101))).toThrow(InvalidTitleError)
  })

  it('bỏ khoảng trắng hai đầu trước khi kiểm tra độ dài', () => {
    const task = createTask(`  ${'a'.repeat(100)}  `)
    expect(task.title).toHaveLength(100)
  })

  it('tạo việc mới chưa hoàn thành, có id riêng', () => {
    const t1 = createTask('Mua sữa')
    const t2 = createTask('Mua sữa')
    expect(t1).toMatchObject({ title: 'Mua sữa', done: false })
    expect(t1.id).not.toBe(t2.id)
  })
})

describe('validateTitle', () => {
  it('trả về mã lý do cho tên sai, null cho tên đúng', () => {
    expect(validateTitle('  ')).toBe('empty')
    expect(validateTitle('a'.repeat(101))).toBe('too_long')
    expect(validateTitle('Mua sữa')).toBeNull()
  })
})

describe('addTask', () => {
  it('thêm vào cuối danh sách mà không sửa mảng cũ', () => {
    const tasks = sample()
    const next = addTask(tasks, 'Đọc sách')
    expect(next).toHaveLength(4)
    expect(next[3].title).toBe('Đọc sách')
    expect(tasks).toHaveLength(3)
  })
})

describe('toggleTask', () => {
  it('đảo trạng thái đúng một việc, không sửa mảng cũ', () => {
    const tasks = sample()
    const next = toggleTask(tasks, 'a')
    expect(next.find((t) => t.id === 'a').done).toBe(true)
    expect(next.find((t) => t.id === 'b').done).toBe(true)
    expect(tasks[0].done).toBe(false)
  })
})

describe('removeTask', () => {
  it('xóa đúng việc theo id', () => {
    const next = removeTask(sample(), 'b')
    expect(next.map((t) => t.id)).toEqual(['a', 'c'])
  })
})

describe('filterTasks', () => {
  it('lọc theo all / active / done', () => {
    const tasks = sample()
    expect(filterTasks(tasks, 'all')).toHaveLength(3)
    expect(filterTasks(tasks, 'active').map((t) => t.id)).toEqual(['a', 'c'])
    expect(filterTasks(tasks, 'done').map((t) => t.id)).toEqual(['b'])
  })
})

describe('countRemaining', () => {
  it('đếm số việc chưa xong', () => {
    expect(countRemaining(sample())).toBe(2)
    expect(countRemaining([])).toBe(0)
  })
})
