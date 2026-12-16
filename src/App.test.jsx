import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { it, expect, beforeEach } from 'vitest'
import App from './App'

beforeEach(() => localStorage.clear())

async function addTask(user, title) {
  await user.type(screen.getByLabelText('Tên công việc'), title)
  await user.click(screen.getByRole('button', { name: 'Thêm' }))
}

it('thêm việc mới và cập nhật bộ đếm', async () => {
  const user = userEvent.setup()
  render(<App />)
  await addTask(user, 'Mua sữa')
  expect(screen.getByText('Mua sữa')).toBeInTheDocument()
  expect(screen.getByText('Còn 1 việc')).toBeInTheDocument()
  expect(screen.getByLabelText('Tên công việc')).toHaveValue('')
})

it('tên chỉ có khoảng trắng: hiện lỗi và không thêm', async () => {
  const user = userEvent.setup()
  render(<App />)
  await addTask(user, '   ')
  expect(screen.getByRole('alert')).toHaveTextContent('không được để trống')
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  expect(screen.getByText('Còn 0 việc')).toBeInTheDocument()
})

it('tên dài 101 ký tự: hiện lỗi và không thêm', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByLabelText('Tên công việc'))
  await user.paste('a'.repeat(101))
  await user.click(screen.getByRole('button', { name: 'Thêm' }))
  expect(screen.getByRole('alert')).toHaveTextContent('tối đa 100 ký tự')
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
})

it('đánh dấu hoàn thành làm giảm bộ đếm', async () => {
  const user = userEvent.setup()
  render(<App />)
  await addTask(user, 'Mua sữa')
  await addTask(user, 'Nộp báo cáo')
  expect(screen.getByText('Còn 2 việc')).toBeInTheDocument()
  await user.click(screen.getByRole('checkbox', { name: 'Mua sữa' }))
  expect(screen.getByRole('checkbox', { name: 'Mua sữa' })).toBeChecked()
  expect(screen.getByText('Còn 1 việc')).toBeInTheDocument()
})

it('xóa một việc khỏi danh sách', async () => {
  const user = userEvent.setup()
  render(<App />)
  await addTask(user, 'Mua sữa')
  await addTask(user, 'Nộp báo cáo')
  const item = screen.getByRole('checkbox', { name: 'Mua sữa' }).closest('li')
  await user.click(within(item).getByRole('button', { name: 'Xóa' }))
  expect(screen.queryByText('Mua sữa')).not.toBeInTheDocument()
  expect(screen.getByText('Nộp báo cáo')).toBeInTheDocument()
  expect(screen.getByText('Còn 1 việc')).toBeInTheDocument()
})

it('lọc Tất cả / Chưa xong / Đã xong', async () => {
  const user = userEvent.setup()
  render(<App />)
  await addTask(user, 'Mua sữa')
  await addTask(user, 'Nộp báo cáo')
  await user.click(screen.getByRole('checkbox', { name: 'Nộp báo cáo' }))

  await user.click(screen.getByRole('button', { name: 'Chưa xong' }))
  expect(screen.getByText('Mua sữa')).toBeInTheDocument()
  expect(screen.queryByText('Nộp báo cáo')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Đã xong' }))
  expect(screen.queryByText('Mua sữa')).not.toBeInTheDocument()
  expect(screen.getByText('Nộp báo cáo')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Tất cả' }))
  expect(screen.getAllByRole('checkbox')).toHaveLength(2)
})

it('đọc danh sách đã lưu trong localStorage khi mở lại', () => {
  localStorage.setItem(
    'todos',
    JSON.stringify([{ id: 'x', title: 'Việc cũ', done: false }]),
  )
  render(<App />)
  expect(screen.getByRole('checkbox', { name: 'Việc cũ' })).not.toBeChecked()
  expect(screen.getByText('Còn 1 việc')).toBeInTheDocument()
})
