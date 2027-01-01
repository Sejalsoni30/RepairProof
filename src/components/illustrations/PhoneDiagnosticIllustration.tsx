import { motion } from 'framer-motion'
import {
  BatteryCharging,
  Camera,
  CheckCircle2,
  FileCheck2,
  Mic,
  ShieldCheck,
  Smartphone,
  Volume2,
} from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useLanguage } from '../../i18n/LanguageContext'

export function PhoneDiagnosticIllustration() {
  const { lang } = useLanguage()
  const { isDark } = useTheme()

  const phoneBody = isDark ? '#18212F' : '#111827'
  const phoneScreen = isDark ? '#111827' : '#F8FAFC'
  const innerCardBg = isDark ? '#1F2937' : '#FFFFFF'
  const innerBorder = isDark ? '#2D3748' : '#E5E7EB'
  const gridStroke = isDark ? '#2D3748' : '#CBD5E1'
  const primaryHex = '#059669'
  const accentHex = isDark ? '#34D399' : '#047857'

  return (
    <div className="relative mx-auto w-full max-w-[460px] select-none">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-elevated)] sm:p-6"
      >
        {/* Top bar of diagnostic card */}
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111827] text-[#34D399] dark:bg-[var(--surface-muted)]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">RepairProof Record</p>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                {lang === 'hi' ? 'उदाहरण दृश्य • साझा जांच' : 'Sample preview • Shared check'}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent)]">
            RP-DEMO
          </span>
        </div>

        <div className="grid grid-cols-12 items-center gap-4">
          {/* Stylized SVG Phone Blueprint */}
          <div className="col-span-5 flex justify-center">
            <div className="relative">
              <svg
                viewBox="0 0 150 265"
                className="h-[224px] w-auto sm:h-[248px]"
                aria-label="Smartphone diagnostic illustration"
              >
                {/* Outer frame */}
                <rect x="6" y="4" width="138" height="257" rx="24" fill={phoneBody} stroke={innerBorder} strokeWidth="1.5" />
                <rect x="13" y="11" width="124" height="243" rx="18" fill={phoneScreen} />

                {/* Speaker notch & camera */}
                <rect x="52" y="18" width="46" height="8" rx="4" fill={phoneBody} />
                <circle cx="88" cy="22" r="2.2" fill={accentHex} />

                {/* Diagnostic grid lines inside phone */}
                <g stroke={gridStroke} strokeWidth="0.8" strokeDasharray="3 3">
                  <line x1="25" y1="74" x2="125" y2="74" />
                  <line x1="25" y1="126" x2="125" y2="126" />
                  <line x1="25" y1="178" x2="125" y2="178" />
                  <line x1="75" y1="44" x2="75" y2="218" />
                </g>

                {/* Touch target nodes */}
                <circle cx="38" cy="60" r="8" fill={primaryHex} fillOpacity="0.16" stroke={primaryHex} strokeWidth="1.5" />
                <circle cx="38" cy="60" r="2.5" fill={primaryHex} />

                <circle cx="112" cy="100" r="8" fill={accentHex} fillOpacity="0.18" stroke={accentHex} strokeWidth="1.5" />
                <circle cx="112" cy="100" r="2.5" fill={accentHex} />

                <circle cx="42" cy="160" r="8" fill="#10B981" fillOpacity="0.18" stroke="#10B981" strokeWidth="1.5" />
                <circle cx="42" cy="160" r="2.5" fill="#10B981" />

                {/* Center shield check card */}
                <rect x="34" y="88" width="82" height="62" rx="12" fill={innerCardBg} stroke={innerBorder} strokeWidth="1.2" />
                <circle cx="75" cy="112" r="14" fill={primaryHex} fillOpacity="0.14" />
                <path
                  d="M69 112.5L73.2 116.7L81.5 107.8"
                  stroke={isDark ? '#34D399' : primaryHex}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <rect x="49" y="133" width="52" height="5" rx="2.5" fill={isDark ? '#9CA3AF' : '#111827'} fillOpacity="0.22" />

                {/* Bottom dual signature sketch bar */}
                <rect x="24" y="196" width="102" height="44" rx="8" fill={innerCardBg} stroke={innerBorder} strokeWidth="1.1" />
                <path
                  d="M34 222 C40 212, 46 226, 52 216 C56 210, 61 223, 66 218"
                  stroke={isDark ? '#F8FAFC' : '#111827'}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <line x1="75" y1="204" x2="75" y2="232" stroke={innerBorder} strokeWidth="1" />
                <path
                  d="M84 221 C90 210, 96 224, 102 215 C107 209, 111 222, 116 217"
                  stroke={isDark ? '#34D399' : primaryHex}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <rect x="34" y="229" width="28" height="3" rx="1.5" fill="#9CA3AF" />
                <rect x="84" y="229" width="28" height="3" rx="1.5" fill="#9CA3AF" />

                {/* Side buttons */}
                <rect x="2" y="68" width="4" height="24" rx="2" fill={primaryHex} />
                <rect x="2" y="100" width="4" height="24" rx="2" fill={primaryHex} />
                <rect x="144" y="82" width="4" height="34" rx="2" fill={accentHex} />
              </svg>

              {/* Soft animated scan bar */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [24, 172, 24] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-x-3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#10B981] to-transparent opacity-75"
              />
            </div>
          </div>

          {/* Right Checklist Summary */}
          <div className="col-span-7 space-y-2.5">
            {[
              { icon: Smartphone, hi: 'स्क्रीन टच व रंग', en: 'Screen touch & colours', badgeHi: 'सामान्य', badgeEn: 'OK', ok: true },
              { icon: Camera, hi: 'फ्रंट व रियर कैमरा', en: 'Front & rear camera', badgeHi: 'सामान्य', badgeEn: 'OK', ok: true },
              { icon: Mic, hi: 'माइक व स्पीकर', en: 'Mic & speaker', badgeHi: 'सामान्य', badgeEn: 'OK', ok: true },
              { icon: Volume2, hi: 'वॉल्यूम व पावर बटन', en: 'Volume & power keys', badgeHi: 'सामान्य', badgeEn: 'OK', ok: true },
              { icon: BatteryCharging, hi: 'चार्जिंग पोर्ट', en: 'Charging port', badgeHi: 'नोट दर्ज', badgeEn: 'Noted', ok: false },
            ].map((row, idx) => {
              const Icon = row.icon
              return (
                <motion.div
                  key={row.en}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + idx * 0.06, duration: 0.35 }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-2 transition-colors hover:border-[var(--border-hover)]"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--primary-ink)]" />
                    <span className="truncate">{lang === 'hi' ? row.hi : row.en}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      row.ok
                        ? 'bg-[var(--success-bg)] text-[var(--success)]'
                        : 'bg-[var(--warning-bg)] text-[var(--warning)]'
                    }`}
                  >
                    {lang === 'hi' ? row.badgeHi : row.badgeEn}
                  </span>
                </motion.div>
              )
            })}

            <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--border-strong)] bg-[#111827] px-3.5 py-2.5 text-[#F8FAFC] dark:bg-[var(--surface-muted)]">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#34D399]" />
                <span className="text-[11px] font-semibold">
                  {lang === 'hi' ? 'दोहरे हस्ताक्षर + PDF' : 'Dual Signed + PDF'}
                </span>
              </div>
              <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
