import logoUrl from '../assets/landchecker-logo.svg'

function SiteFooter() {
  return (
    <footer className="border-t border-line bg-tint">
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-3 px-4 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <img src={logoUrl} alt="" className="h-6 w-auto" />
        <p>Sample data preview · Landchecker</p>
      </div>
    </footer>
  )
}

export default SiteFooter
