import { useSettings } from '../../store/settings'
import { useT } from '../../i18n/useT'

/** EN / हिन्दी segmented switch. Changes every piece of text in the app at once. */
export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const lang = useSettings((s) => s.lang)
  const setLang = useSettings((s) => s.setLang)
  const { t } = useT()
  return (
    <div role="radiogroup" aria-label={t('language')} className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/[0.04] p-1">
      {(['en', 'hi'] as const).map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={lang === l}
          onClick={() => setLang(l)}
          lang={l}
          className={`min-h-9 rounded-full text-sm font-semibold transition-colors ${compact ? 'px-3' : 'px-4'} ${
            lang === l ? 'bg-ink text-night' : 'text-ink hover:bg-white/[0.08]'
          }`}
        >
          {l === 'en' ? 'EN' : 'हिन्दी'}
        </button>
      ))}
    </div>
  )
}
