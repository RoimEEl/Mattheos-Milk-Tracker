import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { importRecordFile, useRecords } from '../../lib/recordStore'
import { exportCSV, exportJSON } from '../../lib/transfer'

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/** Export and import controls for feeding data. */
export function DataControls() {
  const records = useRecords()
  const inputRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)

  const exportFile = (format: 'json' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10)
    const content = format === 'json' ? exportJSON(records) : exportCSV(records)
    const type = format === 'json' ? 'application/json' : 'text/csv'
    download(`milk-tracker-${stamp}.${format}`, content, type)
    setMessage(null)
  }

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const count = await importRecordFile(await file.text(), file.name)
      setIsError(false)
      setMessage(`Imported ${count} record(s).`)
    } catch (error) {
      setIsError(true)
      setMessage(error instanceof Error ? error.message : 'Import failed.')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        onClick={() => exportFile('json')}
        className="flex items-center gap-1 rounded-xl bg-powder px-3 py-2 text-sm font-medium text-forest transition hover:brightness-95"
      >
        <Download className="h-4 w-4" aria-hidden="true" /> JSON
      </button>
      <button
        type="button"
        onClick={() => exportFile('csv')}
        className="flex items-center gap-1 rounded-xl bg-powder px-3 py-2 text-sm font-medium text-forest transition hover:brightness-95"
      >
        <Download className="h-4 w-4" aria-hidden="true" /> CSV
      </button>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex items-center gap-1 rounded-xl border border-sage bg-card px-3 py-2 text-sm font-medium text-forest transition hover:bg-soft-sage"
      >
        <Upload className="h-4 w-4" aria-hidden="true" /> Import
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".json,.csv"
        className="hidden"
        aria-label="Import file"
        onChange={(e) => handleImport(e.target.files?.[0])}
      />
      {message && (
        <p role="status" className={`w-full text-right text-xs ${isError ? 'text-coral-dark' : 'text-forest'}`}>
          {message}
        </p>
      )}
    </div>
  )
}
