import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../lib/db'
import { getAllRecords } from '../../lib/records'
import { refreshRecords } from '../../lib/recordStore'
import { exportJSON } from '../../lib/transfer'
import type { FeedingRecord } from '../../types/feeding'
import { DataControls } from './DataControls'

const record: FeedingRecord = {
  id: 'c1',
  type: 'formula',
  preparedAmount: 4,
  consumedAmount: 3.5,
  preparedAt: '2026-12-28T01:00:00.000Z',
  consumedAt: '2026-12-28T01:30:00.000Z',
  status: 'completed',
  createdAt: '2026-12-28T01:00:00.000Z',
}

function fileInput(): HTMLInputElement {
  return screen.getByLabelText('Import file') as HTMLInputElement
}

describe('DataControls', () => {
  beforeEach(async () => {
    await db.records.clear()
    await refreshRecords()
  })

  it('imports a valid JSON export', async () => {
    render(<DataControls />)
    const file = new File([exportJSON([record])], 'backup.json', { type: 'application/json' })
    fireEvent.change(fileInput(), { target: { files: [file] } })

    expect(await screen.findByText('Imported 1 record(s).')).toBeInTheDocument()
    expect(await getAllRecords()).toEqual([record])
  })

  it('shows an error and saves nothing for an invalid file', async () => {
    render(<DataControls />)
    const file = new File(['{"records": [{"id": "bad"}]}'], 'bad.json', {
      type: 'application/json',
    })
    fireEvent.change(fileInput(), { target: { files: [file] } })

    expect(await screen.findByText(/invalid feeding record/)).toBeInTheDocument()
    await waitFor(async () => expect(await getAllRecords()).toEqual([]))
  })

  it('exports JSON through a download', async () => {
    await db.records.bulkPut([record])
    await refreshRecords()
    const createObjectURL = vi.fn(() => 'blob:mock')
    const revokeObjectURL = vi.fn()
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    render(<DataControls />)
    fireEvent.click(screen.getByRole('button', { name: /JSON/ }))

    expect(createObjectURL).toHaveBeenCalled()
    expect(click).toHaveBeenCalled()
    click.mockRestore()
  })
})
