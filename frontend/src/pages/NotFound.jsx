import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center py-section-sm">
        <div className="text-center px-6 flex flex-col gap-gutter-md items-center">
          <p className="font-mono text-[5rem] leading-none text-outline-variant">404</p>
          <h1 className="font-headline text-headline-md text-on-surface">Page not found</h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            The page you're looking for doesn't exist or has been moved.
          </p>
          <Link to="/" className="mt-2 px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors duration-state-change">
            Back to home
          </Link>
        </div>
      </main>
    </div>
  )
}
