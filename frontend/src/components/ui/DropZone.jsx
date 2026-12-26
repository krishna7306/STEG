import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { UploadCloud, X, ImageIcon, ScanLine } from 'lucide-react'

function formatBytes(bytes) {
  if (bytes < 1024)       return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function DropZone({
  onFileSelect,
  label     = 'Drop image here or browse',
  hint      = 'PNG, JPG or WebP',
  accept    = 'image/*',
  scanning  = false,   // show scanning animation while backend processes
  className = '',
}) {
  const inputRef = useRef(null)
  const [dragging,  setDragging]  = useState(false)
  const [preview,   setPreview]   = useState(null)
  const [fileName,  setFileName]  = useState('')
  const [fileSize,  setFileSize]  = useState(0)

  const [problem,   setProblem]   = useState('')

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const handleFile = (file) => {
    if (!file || scanning) return
    if (!file.type.startsWith('image/')) {
      setProblem('That file is not a supported image. Please use a PNG, JPG or WebP.')
      return
    }
    setProblem('')
    setPreview(URL.createObjectURL(file))
    setFileName(file.name)
    setFileSize(file.size)
    onFileSelect?.(file)
  }

  const handleDrop    = (e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]) }
  const handleChange  = (e) => handleFile(e.target.files[0])
  const clear         = (e) => {
    e.stopPropagation()
    setPreview(null); setFileName(''); setFileSize(0)
    if (inputRef.current) inputRef.current.value = ''
    onFileSelect?.(null)
  }

  return (
    <div
      className={`
        relative rounded-2xl border-2 border-dashed transition-all duration-250
        cursor-pointer overflow-hidden select-none corner-glow
        ${dragging
          ? 'border-accent/70 bg-accent/5 shadow-glow'
          : preview
            ? 'border-bg-border bg-bg-card cursor-default'
            : 'border-bg-border bg-bg-card hover:border-accent/40 hover:bg-bg-elevated/60'}
        ${className}
      `}
      onClick={() => !preview && inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && !preview && inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept={accept} className="sr-only" tabIndex={-1} onChange={handleChange} />

      <AnimatePresence mode="wait">
        {preview ? (
          /* ── Image preview ─────────────────────────────── */
          <motion.div
            key="preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative"
          >
            {/* image */}
            <img src={preview} alt="Preview" className="w-full h-64 object-contain" />

            {/* dark overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-bg-base/90 via-bg-base/20 to-transparent" />

            {/* scanning animation when processing */}
            <AnimatePresence>
              {scanning && (
                <motion.div
                  key="scan"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3"
                >
                  {/* scan line */}
                  <div className="scan-line" />

                  {/* icon + label */}
                  <div className="flex flex-col items-center gap-2 z-10">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                    >
                      <ScanLine size={22} className="text-accent/80" />
                    </motion.div>
                    <p className="text-xs font-mono text-accent/80 tracking-wider">
                      PROCESSING IMAGE
                    </p>
                    {/* animated dots progress */}
                    <div className="flex gap-1.5 mt-1">
                      {[0, 1, 2, 3].map((i) => (
                        <motion.div
                          key={i}
                          className="w-1.5 h-1.5 rounded-full bg-accent/60"
                          animate={{ opacity: [0.2, 1, 0.2] }}
                          transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.3 }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* bottom meta row */}
            <div className="absolute bottom-3 left-3 right-10 flex items-center gap-2">
              <ImageIcon size={12} className="text-tx-secondary flex-shrink-0" />
              <span className="text-xs font-medium text-tx-secondary truncate">{fileName}</span>
              {fileSize > 0 && (
                <span className="text-2xs text-tx-muted flex-shrink-0">
                  {formatBytes(fileSize)}
                </span>
              )}
            </div>

            {/* clear button */}
            <button
              type="button"
              aria-label="Remove image"
              onClick={clear}
              disabled={scanning}
              className="absolute top-3 right-3 w-7 h-7 rounded-full
                         bg-bg-base/80 border border-bg-border
                         flex items-center justify-center
                         text-tx-muted hover:text-danger hover:border-danger/30
                         transition-all disabled:opacity-30"
            >
              <X size={12} />
            </button>
          </motion.div>

        ) : (
          /* ── Empty / drag state ────────────────────────── */
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-14 px-6 text-center"
          >
            <motion.div
              animate={{ y: dragging ? -6 : 0 }}
              transition={{ type: 'spring', stiffness: 320 }}
              className="relative mb-4"
            >
              {/* glow ring */}
              <div
                className={`absolute inset-0 rounded-2xl transition-opacity duration-300 ${dragging ? 'opacity-100' : 'opacity-0'}`}
                style={{ boxShadow: '0 0 20px rgba(79,140,255,0.4)' }}
              />
              <div className="w-14 h-14 rounded-2xl bg-bg-elevated border border-bg-border
                              flex items-center justify-center relative">
                <UploadCloud size={22} className={`transition-colors duration-200 ${dragging ? 'text-accent' : 'text-tx-muted'}`} />
              </div>
            </motion.div>

            <p className="text-sm font-semibold text-tx-secondary mb-1">{label}</p>
            <p className={`text-xs ${problem ? 'text-danger' : 'text-tx-muted'}`} role={problem ? 'alert' : undefined}>{problem || hint}</p>

            {/* animated dash border on drag */}
            <AnimatePresence>
              {dragging && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute inset-1 rounded-xl border-2 border-accent/50 pointer-events-none"
                  style={{ borderStyle: 'dashed' }}
                />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
