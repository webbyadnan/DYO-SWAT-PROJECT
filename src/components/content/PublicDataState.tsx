interface PublicDataStateProps {
  error: string | null
  isLoading: boolean
}

export default function PublicDataState({ error, isLoading }: PublicDataStateProps) {
  if (isLoading) return <p className="result-summary" role="status">Checking the latest published records…</p>
  if (!error) return null

  return (
    <div className="prototype-note" role="status">
      <strong>Showing the approved preview</strong>
      <span>Live records are temporarily unavailable. The reviewed prototype content remains visible.</span>
    </div>
  )
}
