import { useT } from '../../i18n/useT'

/** Three ink cards riffling while a table loads. */
export function LoadingScreen() {
  const { t } = useT()
  return (
    <div className="fixed inset-0 grid place-items-center bg-night" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-6">
        <div className="relative h-16 w-12">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="absolute inset-0 grid place-items-center rounded-lg border border-hot/80 bg-[#121015] motion-safe:animate-[cv-deal_1.4s_ease-in-out_infinite]"
              style={{ animationDelay: `${i * 0.18}s`, transform: `rotate(${(i - 1) * 8}deg)` }}
            >
              <span className="h-4 w-3 bg-hot [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]" />
            </div>
          ))}
        </div>
        <p className="text-sm font-medium tracking-wide text-muted">{t('loadingTable')}</p>
      </div>
      <style>{`@keyframes cv-deal{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-10px) rotate(6deg)}}`}</style>
    </div>
  )
}
