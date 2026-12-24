import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/common'
import { Container } from '@/components/ui'
import { APP_CONFIG } from '@/utils/constants'
import { FOOTER_COLUMNS } from '@/utils/landingData'

const CURRENT_YEAR = new Date().getFullYear()

/**
 * Shared site footer with MediAssist AI branding and quick navigation.
 */
export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-slate-50/70">
      <Container className="py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <BrandLogo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
              {APP_CONFIG.description}
            </p>
            <p className="mt-4 text-xs text-slate-500">
              Inquiries:{' '}
              <a
                href={`mailto:${APP_CONFIG.supportEmail}`}
                className="font-medium text-teal-700 hover:text-brand-600 hover:underline"
              >
                {APP_CONFIG.supportEmail}
              </a>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 lg:col-span-6 lg:justify-items-end">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.heading}>
                <h3 className="text-sm font-semibold text-slate-900">
                  {column.heading}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => {
                    const target = link.hash ? `${link.to}${link.hash}` : link.to
                    return (
                      <li key={link.label}>
                        <Link
                          to={target}
                          className="text-sm text-slate-600 transition-colors hover:text-brand-600"
                        >
                          {link.label}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {CURRENT_YEAR} {APP_CONFIG.name}. All rights reserved.
          </p>
          <p>Educational AI support — not a substitute for professional medical care.</p>
        </div>
      </Container>
    </footer>
  )
}
