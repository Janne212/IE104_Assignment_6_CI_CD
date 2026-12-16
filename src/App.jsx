import { useEffect, useState } from 'react'
import {
  FILTERS,
  InvalidTitleError,
  addTask,
  countRemaining,
  filterTasks,
  removeTask,
  toggleTask,
} from './lib/todo'
import { loadTasks, saveTasks } from './lib/storage'

const FILTER_BUTTONS = [
  { value: FILTERS.all, label: 'Tất cả' },
  { value: FILTERS.active, label: 'Chưa xong' },
  { value: FILTERS.done, label: 'Đã xong' },
]

export default function App() {
  const [tasks, setTasks] = useState(() => loadTasks())
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState(FILTERS.all)

  useEffect(() => {
    saveTasks(tasks)
  }, [tasks])

  function handleSubmit(event) {
    event.preventDefault()
    try {
      // Tính ngay tại đây (không dùng updater) để lỗi tên sai được try/catch bắt đồng bộ
      setTasks(addTask(tasks, title))
      setTitle('')
      setError('')
    } catch (err) {
      if (!(err instanceof InvalidTitleError)) throw err
      setError(err.message)
    }
  }

  const visibleTasks = filterTasks(tasks, filter)
  const remaining = countRemaining(tasks)

  return (
    <main className="app">
      <h1>Danh sách công việc</h1>

      <form className="add-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="new-task">Tên công việc</label>
        <div className="add-row">
          <input
            id="new-task"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? 'new-task-error' : undefined}
            autoComplete="off"
          />
          <button type="submit">Thêm</button>
        </div>
        {error && (
          <p id="new-task-error" className="error" role="alert">
            {error}
          </p>
        )}
      </form>

      <div className="filters" role="group" aria-label="Lọc công việc">
        {FILTER_BUTTONS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ul className="task-list" aria-label="Công việc">
        {visibleTasks.map((task) => (
          <li key={task.id} className={task.done ? 'done' : undefined}>
            <label>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => setTasks((current) => toggleTask(current, task.id))}
              />
              <span>{task.title}</span>
            </label>
            <button
              type="button"
              className="delete"
              onClick={() => setTasks((current) => removeTask(current, task.id))}
            >
              Xóa
            </button>
          </li>
        ))}
      </ul>

      <p className="remaining" aria-live="polite">{`Còn ${remaining} việc`}</p>
    </main>
  )
}
