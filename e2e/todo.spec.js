import { test, expect } from '@playwright/test'

async function addTask(page, title) {
  await page.getByLabel('Tên công việc').fill(title)
  await page.getByRole('button', { name: 'Thêm' }).click()
}

test('thêm rồi hoàn thành một việc', async ({ page }) => {
  await page.goto('/')
  await addTask(page, 'Nộp báo cáo')
  await page.getByRole('checkbox', { name: 'Nộp báo cáo' }).check()
  await expect(page.getByText('Còn 0 việc')).toBeVisible()
})

test('thêm → hoàn thành → lọc', async ({ page }) => {
  await page.goto('/')
  await addTask(page, 'Mua sữa')
  await addTask(page, 'Nộp báo cáo')
  await page.getByRole('checkbox', { name: 'Nộp báo cáo' }).check()
  await expect(page.getByText('Còn 1 việc')).toBeVisible()

  await page.getByRole('button', { name: 'Chưa xong' }).click()
  await expect(page.getByText('Mua sữa')).toBeVisible()
  await expect(page.getByText('Nộp báo cáo')).toBeHidden()

  await page.getByRole('button', { name: 'Đã xong' }).click()
  await expect(page.getByText('Mua sữa')).toBeHidden()
  await expect(page.getByText('Nộp báo cáo')).toBeVisible()

  await page.getByRole('button', { name: 'Tất cả' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
})

test('tải lại trang vẫn còn dữ liệu', async ({ page }) => {
  await page.goto('/')
  await addTask(page, 'Mua sữa')
  await addTask(page, 'Nộp báo cáo')
  await page.getByRole('checkbox', { name: 'Mua sữa' }).check()

  await page.reload()

  await expect(page.getByRole('checkbox', { name: 'Mua sữa' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Nộp báo cáo' })).not.toBeChecked()
  await expect(page.getByText('Còn 1 việc')).toBeVisible()
})

test('tên rỗng bị từ chối và hiện thông báo lỗi', async ({ page }) => {
  await page.goto('/')
  await addTask(page, '   ')
  await expect(page.getByRole('alert')).toContainText('không được để trống')
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})
