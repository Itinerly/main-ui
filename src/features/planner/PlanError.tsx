import { ApiError } from '@/api'
import { useT } from '@/shared/i18n'
import { Button, IconButton } from '@/shared/ui/button'
import { Alert } from '@/shared/ui/notice'
import { Page } from '@/shared/ui/page'

/** The backend could not plan: what happened, and what to do next. */
export function PlanError({
  error,
  onRetry,
  onBack,
}: {
  error: unknown
  onRetry: () => void
  onBack: () => void
}) {
  const t = useT()
  const api = error instanceof ApiError ? error : null
  const title = api?.isTimeout ? t('error.timeout.title') : (api?.title ?? t('error.generic'))
  const detail =
    api?.status === 404
      ? t('error.unsupportedCity')
      : api?.isTimeout
        ? t('error.timeout.text')
        : api?.isEngineDown
          ? t('error.engineDown')
          : api?.status === 403
            ? (api.detail ?? t('error.reload'))
            : api?.status === 429
              ? t('error.tooMany')
              : (api?.detail ?? t('error.retry'))
  return (
    <Page>
      <IconButton icon="back" label={t('common.back')} onClick={onBack} />
      <Alert title={title}>{detail}</Alert>
      <div className="mt-auto lg:mt-4">
        <Button onClick={onRetry}>{t('common.tryAgain')}</Button>
      </div>
    </Page>
  )
}
