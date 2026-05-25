import { Button } from '@/components/primitives/Button'

interface SettingsSaveRowProps {
  saving: boolean
  saved: boolean
  error?: string
}

export function SettingsSaveRow({ saving, saved, error }: SettingsSaveRowProps) {
  return (
    <div className="flex items-center gap-3 justify-end pt-3 border-t border-line-soft">
      {saved && <span className="text-body text-green">Salvo!</span>}
      {error && <span className="text-body text-red" role="alert" aria-live="polite">{error}</span>}
      <Button type="submit" variant="primary" size="lg" loading={saving}>
        {saving ? 'Salvando...' : 'Salvar alterações'}
      </Button>
    </div>
  )
}
