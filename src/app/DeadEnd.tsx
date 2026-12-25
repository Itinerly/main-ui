import { Link } from '@tanstack/react-router'
import { useT } from '@/shared/i18n'
import { Alert } from '@/shared/ui/notice'
import { Page } from '@/shared/ui/page'

/** A link that leads nowhere. */
export function DeadEnd() {
  const t = useT()
  return (
    <Page>
      <Alert title={t('deadEnd.title')}>{t('deadEnd.text')}</Alert>
      <Link
        to="/"
        className="mt-auto grid h-[52px] place-items-center rounded-chip bg-ink text-headline text-on-ink"
      >
        {t('deadEnd.home')}
      </Link>
    </Page>
  )
}
