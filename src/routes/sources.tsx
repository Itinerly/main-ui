import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { DataSources } from '@/features/credits'
import { useT } from '@/shared/i18n'
import { IconButton } from '@/shared/ui/button'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { Page } from '@/shared/ui/page'

export const Route = createFileRoute('/sources')({ component: SourcesPage })

function SourcesPage() {
  const t = useT()
  const navigate = useNavigate()
  return (
    <Page>
      <div className="flex items-center justify-between">
        <IconButton icon="back" label={t('common.back')} onClick={() => navigate({ to: '/' })} />
        <LanguageSwitch />
      </div>
      <h1 className="text-large-title">{t('sources.title')}</h1>
      <DataSources />
    </Page>
  )
}
