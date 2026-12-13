interface PublicDataStateProps {
  error: string | null
  isLoading: boolean
}

export default function PublicDataState({ error, isLoading }: PublicDataStateProps) {
  if (isLoading) return <p className="result-summary" role="status" data-public-loading="true">Checking the latest published records…</p>
  if (!error) return null

  return (
    <div className="prototype-note" role="status">
      <strong>Latest records unavailable</strong>
      <span>Please try again shortly or contact DYO Swat for current information.</span>
    </div>
  )
}
