import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  FileText,
  Loader2,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { extractApiError } from '@/services/apiClient'
import {
  analyzeReportRequest,
  deleteReportRequest,
  getReportRequest,
  listReportsRequest,
  MAX_REPORT_FILE_SIZE_BYTES,
  MAX_REPORT_FILE_SIZE_MB,
} from '@/services/reportService'
import { cn } from '@/utils/cn'

const STATUS_BADGE_MAP = {
  within_range: { label: 'Within Printed Range', tone: 'teal' },
  low: { label: 'Below Printed Range', tone: 'blue' },
  high: { label: 'Above Printed Range', tone: 'sky' },
  outside_range: { label: 'Outside Printed Range', tone: 'sky' },
  unspecified: { label: 'Range Not Specified', tone: 'neutral' },
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function validatePdfFile(file) {
  if (!file) return 'Please select a PDF file.'
  const isPdfName = file.name.toLowerCase().endsWith('.pdf')
  const isPdfType = file.type === 'application/pdf' || file.type === ''
  if (!isPdfName || !isPdfType) {
    return 'Only PDF files (.pdf) are supported.'
  }
  if (file.size > MAX_REPORT_FILE_SIZE_BYTES) {
    return `File exceeds the maximum size limit of ${MAX_REPORT_FILE_SIZE_MB} MB.`
  }
  if (file.size === 0) {
    return 'The selected PDF file is empty.'
  }
  return ''
}

function ReportViewer({ report, onDelete, isDeleting }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const analysis = report?.analysis || {}
  const parameters = Array.isArray(analysis.parameters) ? analysis.parameters : []
  const terminology = Array.isArray(analysis.terminology) ? analysis.terminology : []
  const itemsToDiscuss = Array.isArray(analysis.itemsToDiscuss)
    ? analysis.itemsToDiscuss
    : []
  const emergency = analysis.emergencyWarning

  return (
    <div className="space-y-5">
      {/* Report Header */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200/70">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="break-words text-lg font-bold text-slate-900">
                {report.originalFilename}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Uploaded {formatDate(report.createdAt)}</span>
                <span>·</span>
                <span>{formatFileSize(report.fileSizeBytes)}</span>
                {report.pageCount > 0 && (
                  <>
                    <span>·</span>
                    <span>
                      {report.pageCount} {report.pageCount === 1 ? 'page' : 'pages'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-rose-700">Delete permanently?</span>
              <Button
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={async () => {
                  await onDelete(report.id)
                  setConfirmDelete(false)
                }}
                className="border-rose-300 bg-rose-600 text-white hover:bg-rose-700"
              >
                {isDeleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  'Confirm'
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              className="self-start text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete Report
            </Button>
          )}
        </div>
      </Card>

      {/* Emergency Warning */}
      {emergency?.hasWarning && (
        <Alert variant="error" title="Urgent Care Warning">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{emergency.message}</span>
          </div>
        </Alert>
      )}

      {/* AI Summary */}
      <Card className="p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <h3 className="text-base font-semibold text-slate-900">Report Summary</h3>
          <Badge tone="teal">AI Educational Explanation</Badge>
        </div>
        <p className="text-sm leading-relaxed text-slate-700">{analysis.summary}</p>
        {analysis.disclaimer && (
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {analysis.disclaimer}
          </p>
        )}
      </Card>

      {/* Extracted Parameters Table */}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Extracted Parameters
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Values and reference ranges are copied as printed in your report. Status labels
              appear only when the report provides a reference range.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge tone="blue">Report Data</Badge>
            <Badge tone="teal">AI Explanation</Badge>
          </div>
        </div>

        {parameters.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            No structured numeric or named parameters were detected in this PDF.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 sm:px-6">Parameter</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Printed Reference Range</th>
                  <th className="px-4 py-3">Range Status</th>
                  <th className="bg-teal-50/40 px-4 py-3 text-teal-800 sm:px-6">
                    Educational Explanation (AI)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parameters.map((param, idx) => {
                  const statusMeta =
                    STATUS_BADGE_MAP[param.reportStatus] || STATUS_BADGE_MAP.unspecified
                  return (
                    <tr key={`${param.name}-${idx}`} className="align-top hover:bg-slate-50/50">
                      <td className="px-4 py-3.5 font-medium text-slate-900 sm:px-6">
                        {param.name}
                      </td>
                      <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                        {param.value || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {param.unit || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {param.referenceRange || 'Not printed'}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={statusMeta.tone} className="whitespace-nowrap">
                          {statusMeta.label}
                        </Badge>
                      </td>
                      <td className="bg-teal-50/20 px-4 py-3.5 text-xs leading-relaxed text-slate-700 sm:px-6">
                        {param.explanation || '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Terminology & Items to Discuss */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              Medical Terminology Explained
            </h3>
          </div>
          {terminology.length === 0 ? (
            <p className="text-sm text-slate-500">
              No additional terminology definitions were needed for this report.
            </p>
          ) : (
            <dl className="space-y-3">
              {terminology.map((item, idx) => (
                <div
                  key={`${item.term}-${idx}`}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <dt className="text-sm font-semibold text-slate-900">{item.term}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.explanation}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <MessageSquarePlus className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              Items to Discuss With Your Doctor
            </h3>
          </div>
          {itemsToDiscuss.length === 0 ? (
            <p className="text-sm text-slate-500">
              Bring this report to your next appointment for personalized interpretation.
            </p>
          ) : (
            <ul className="space-y-2.5 text-sm text-slate-700">
              {itemsToDiscuss.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl border border-teal-100/80 bg-teal-50/35 p-3"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-xs leading-relaxed sm:text-sm">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

/**
 * AI-powered Medical Report Analyzer page with drag-and-drop PDF upload,
 * explicit consent check, upload progress bar, structured table viewer,
 * report history, and permanent deletion.
 */
export function MedicalReports() {
  const fileInputRef = useRef(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [consentChecked, setConsentChecked] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const [isUploading, setIsUploading] = useState(false)
  const [uploadPercent, setUploadPercent] = useState(0)
  const [apiError, setApiError] = useState(null)

  const [reports, setReports] = useState([])
  const [page, setPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isLoadingList, setIsLoadingList] = useState(false)

  const [activeReport, setActiveReport] = useState(null)
  const [isLoadingReport, setIsLoadingReport] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const fetchReports = useCallback(async ({ nextPage = 1, append = false } = {}) => {
    setIsLoadingList(true)
    try {
      const response = await listReportsRequest({ page: nextPage, limit: 20 })
      const items = response?.data?.reports || []
      const pagination = response?.data?.pagination

      setReports((prev) => (append ? [...prev, ...items] : items))
      setPage(pagination?.page || nextPage)
      setHasNextPage(Boolean(pagination?.hasNextPage))
    } catch {
      // Leave list calm; errors surface cleanly on active actions
    } finally {
      setIsLoadingList(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    const loadInitialReports = async () => {
      try {
        const response = await listReportsRequest({ page: 1, limit: 20 })
        if (!isMounted) return
        const items = response?.data?.reports || []
        const pagination = response?.data?.pagination
        setReports(items)
        setPage(pagination?.page || 1)
        setHasNextPage(Boolean(pagination?.hasNextPage))
      } catch {
        // Leave list calm; errors surface cleanly on active actions
      }
    }

    loadInitialReports()

    return () => {
      isMounted = false
    }
  }, [])

  const handleSelectFile = (file) => {
    setApiError(null)
    const validationError = validatePdfFile(file)
    if (validationError) {
      setSelectedFile(null)
      setFileError(validationError)
      return
    }
    setFileError('')
    setSelectedFile(file)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const droppedFile = event.dataTransfer?.files?.[0]
    if (droppedFile) {
      handleSelectFile(droppedFile)
    }
  }

  const handleAnalyze = async (event) => {
    event.preventDefault()
    if (isUploading) return

    const validationError = validatePdfFile(selectedFile)
    if (validationError) {
      setFileError(validationError)
      return
    }

    if (!consentChecked) {
      setApiError({
        message: 'Please provide explicit consent before uploading and analyzing your report.',
        details: [],
      })
      return
    }

    setApiError(null)
    setFileError('')
    setUploadPercent(0)
    setIsUploading(true)

    try {
      const response = await analyzeReportRequest(
        selectedFile,
        true,
        (percent) => setUploadPercent(percent)
      )
      const created = response?.data?.report
      if (!created) {
        throw new Error('Unexpected response received from server.')
      }

      setActiveReport(created)
      setSelectedFile(null)
      setConsentChecked(false)
      setUploadPercent(100)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      await fetchReports({ nextPage: 1, append: false })
    } catch (error) {
      setApiError(
        extractApiError(error, 'Failed to analyze the medical report. Please try again.')
      )
    } finally {
      setIsUploading(false)
    }
  }

  const handleOpenReport = async (id) => {
    if (isLoadingReport || activeReport?.id === id) return
    setApiError(null)
    setIsLoadingReport(true)
    try {
      const response = await getReportRequest(id)
      if (response?.data?.report) {
        setActiveReport(response.data.report)
      }
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to load the selected report.'))
    } finally {
      setIsLoadingReport(false)
    }
  }

  const handleDeleteReport = async (id) => {
    setDeletingId(id)
    setApiError(null)
    try {
      await deleteReportRequest(id)
      setReports((prev) => prev.filter((item) => item.id !== id))
      if (activeReport?.id === id) {
        setActiveReport(null)
      }
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to delete the report.'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Persistent safety disclaimer */}
      <Alert variant="warning" title="Educational Report Review Only">
        MediAssist AI explains printed lab terminology and reference ranges for educational
        purposes only. It does not diagnose diseases, prescribe medications, or replace your
        physician. Always discuss your report with a qualified healthcare professional.
      </Alert>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Upload & Analyze Panel */}
        <Card className="p-5 sm:p-6 xl:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Upload Medical Report (PDF)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Text-based PDF only · Max {MAX_REPORT_FILE_SIZE_MB} MB · Stored privately
              </p>
            </div>
            <Badge tone="teal">Private Storage</Badge>
          </div>

          <form onSubmit={handleAnalyze} className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !isUploading && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-colors',
                isDragging
                  ? 'border-teal-500 bg-teal-50/60'
                  : 'border-slate-200 bg-slate-50/70 hover:border-brand-300 hover:bg-brand-50/30',
                isUploading && 'pointer-events-none opacity-60'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handleSelectFile(e.target.files?.[0])}
              />

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-xs ring-1 ring-inset ring-slate-200/80">
                <UploadCloud className="h-6 w-6" aria-hidden="true" />
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-800">
                Drag and drop your PDF report here, or click to browse
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Common personal identifiers are redacted before educational AI review.
              </p>
            </div>

            {fileError && (
              <Alert variant="error" title={fileError} />
            )}

            {selectedFile && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-200/70 bg-brand-50/40 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => {
                    setSelectedFile(null)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-800 disabled:opacity-50"
                  aria-label="Remove selected file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Explicit Consent Checkbox */}
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={consentChecked}
                disabled={isUploading}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 cursor-pointer accent-teal-600"
              />
              <span className="leading-relaxed">
                <strong className="inline-flex items-center gap-1 text-slate-900">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  Explicit Consent:
                </strong>{' '}
                I consent to uploading this PDF to private storage and processing redacted
                report text with Google Gemini strictly for general educational explanation.
                Raw extracted text is cleared immediately after analysis, and I can permanently
                delete this report anytime.
              </span>
            </label>

            {/* Upload Progress Bar */}
            {isUploading && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" aria-hidden="true" />
                    {uploadPercent < 100
                      ? `Uploading PDF… ${uploadPercent}%`
                      : 'Extracting text and preparing educational summary…'}
                  </span>
                  <span className="tabular-nums">{uploadPercent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-600 to-teal-500 transition-all duration-200"
                    style={{ width: `${Math.max(uploadPercent, 8)}%` }}
                  />
                </div>
              </div>
            )}

            {apiError && (
              <Alert variant="error" title={apiError.message} details={apiError.details} />
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="teal"
                size="md"
                disabled={isUploading || !selectedFile || !consentChecked}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Analyzing Report…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Upload & Analyze Report
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>

        {/* Previous Report History */}
        <Card className="flex flex-col p-5 sm:p-6 xl:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Report History
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Your privately stored analyses
              </p>
            </div>
            <Badge tone="neutral">{reports.length}</Badge>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto max-h-[420px]">
            {isLoadingList && reports.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden="true" />
                <span>Loading reports…</span>
              </div>
            ) : reports.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs leading-relaxed text-slate-500">
                No medical reports uploaded yet. Upload a text-based PDF to view its structured
                explanation here.
              </p>
            ) : (
              reports.map((item) => {
                const isSelected = activeReport?.id === item.id
                return (
                  <div
                    key={item.id}
                    className={cn(
                      'flex items-start justify-between gap-2 rounded-xl border p-3 transition-colors',
                      isSelected
                        ? 'border-brand-200 bg-gradient-to-r from-brand-50/90 to-teal-50/70'
                        : 'border-slate-200/70 bg-white hover:border-teal-200 hover:bg-slate-50/60'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenReport(item.id)}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
                        {item.originalFilename}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatDate(item.createdAt)} · {item.parameterCount || 0} parameters
                      </p>
                      {item.hasEmergencyWarning && (
                        <Badge tone="sky" className="mt-1.5 text-[10px]">
                          Urgent Review Flag
                        </Badge>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteReport(item.id)}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      title="Delete report permanently"
                      aria-label={`Delete ${item.originalFilename}`}
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )
              })
            )}
          </div>

          {hasNextPage && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isLoadingList}
              onClick={() => fetchReports({ nextPage: page + 1, append: true })}
              className="mt-3 w-full text-xs"
            >
              Load more reports
            </Button>
          )}
        </Card>
      </div>

      {/* Selected Report Structured View */}
      {isLoadingReport ? (
        <Card className="flex items-center justify-center gap-2.5 py-14 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
          <span>Loading report analysis…</span>
        </Card>
      ) : activeReport ? (
        <ReportViewer
          report={activeReport}
          onDelete={handleDeleteReport}
          isDeleting={deletingId === activeReport.id}
        />
      ) : null}
    </div>
  )
}
