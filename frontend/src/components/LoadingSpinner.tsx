function LoadingSpinner() {
  return (
    <div className="absolute inset-0 bg-[var(--bg-app)]/80 rounded-xl flex items-center justify-center z-10">
      <div className="w-8 h-8 border-4 border-[var(--nav-border)] border-t-primary rounded-full animate-spin"></div>
    </div>
  )
}

export default LoadingSpinner