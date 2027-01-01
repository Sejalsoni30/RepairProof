import { motion } from 'framer-motion'
import { BatteryCharging, Camera, CheckCircle2, FileCheck2, Mic, ShieldCheck, Smartphone, Volume2 } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'

export function PhoneDiagnosticIllustration() {
  const { lang } = useLanguage()

  return (
    <div className="relative mx-auto w-full max-w-[460px] select-none">
      {/* Subtle circular blueprint halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-tr from-[#2563EB]/10 via-[#38BDF8]/12 to-transparent blur-2xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="relative rounded-3xl border border-slate-200/80 bg-white p-5 shadow-elevated sm:p-6"
      >
        {/* Top bar of diagnostic card */}
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#101B32] text-[#38BDF8]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#101B32]">RepairProof Record</p>
              <p className="text-[11px] font-medium text-slate-500">
                {lang === 'hi' ? 'उदाहरण दृश्य • साझा जांच' : 'Sample preview • Shared check'}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200/80">
            RP-DEMO
          </span>
        </div>

        <div className="grid grid-cols-12 items-center gap-4">
          {/* Stylized SVG Phone Blueprint */}
          <div className="col-span-5 flex justify-center">
            <div className="relative">
              <svg
                viewBox="0 0 150 265"
                className="h-[224px] w-auto drop-shadow-sm sm:h-[248px]"
                aria-label="Smartphone diagnostic blueprint illustration"
              >
                {/* Outer frame */}
                <rect x="6" y="4" width="138" height="257" rx="24" fill="#101B32" />
                <rect x="13" y="11" width="124" height="243" rx="18" fill="#F5F7FB" />

                {/* Speaker notch & camera */}
                <rect x="52" y="18" width="46" height="8" rx="4" fill="#101B32" />
                <circle cx="88" cy="22" r="2.2" fill="#38BDF8" />

                {/* Diagnostic grid lines inside phone */}
                <g stroke="#CBD5E1" strokeWidth="0.8" strokeDasharray="3 3">
                  <line x1="25" y1="74" x2="125" y2="74" />
                  <line x1="25" y1="126" x2="125" y2="126" />
                  <line x1="25" y1="178" x2="125" y2="178" />
                  <line x1="75" y1="44" x2="75" y2="218" />
                </g>

                {/* Touch target nodes */}
                <circle cx="38" cy="60" r="8" fill="#2563EB" fillOpacity="0.14" stroke="#2563EB" strokeWidth="1.5" />
                <circle cx="38" cy="60" r="2.5" fill="#2563EB" />

                <circle cx="112" cy="100" r="8" fill="#38BDF8" fillOpacity="0.2" stroke="#0284C7" strokeWidth="1.5" />
                <circle cx="112" cy="100" r="2.5" fill="#0284C7" />

                <circle cx="42" cy="160" r="8" fill="#10B981" fillOpacity="0.16" stroke="#059669" strokeWidth="1.5" />
                <circle cx="42" cy="160" r="2.5" fill="#059669" />

                {/* Center shield check card */}
                <rect x="34" y="88" width="82" height="62" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
                <circle cx="75" cy="112" r="14" fill="#EFF6FF" />
                <path
                  d="M69 112.5L73.2 116.7L81.5 107.8"
                  stroke="#2563EB"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <rect x="49" y="133" width="52" height="5" rx="2.5" fill="#101B32" fillOpacity="0.12" />

                {/* Bottom dual signature sketch bar */}
                <rect x="24" y="196" width="102" height="44" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.1" />
                <path
                  d="M34 222 C40 212, 46 226, 52 216 C56 210, 61 223, 66 218"
                  stroke="#101B32"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <line x1="75" y1="204" x2="75" y2="232" stroke="#E2E8F0" strokeWidth="1" />
                <path
                  d="M84 221 C90 210, 96 224, 102 215 C107 209, 111 222, 116 217"
                  stroke="#2563EB"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <rect x="34" y="229" width="28" height="3" rx="1.5" fill="#94A3B8" />
                <rect x="84" y="229" width="28" height="3" rx="1.5" fill="#94A3B8" />

                {/* Side buttons */}
                <rect x="2" y="68" width="4" height="24" rx="2" fill="#2563EB" />
                <rect x="2" y="100" width="4" height="24" rx="2" fill="#2563EB" />
                <rect x="144" y="82" width="4" height="34" rx="2" fill="#38BDF8" />
              </svg>

              {/* Soft animated scan ring */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [24, 172, 24] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-x-3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent opacity-80"
              />
            </div>
          </div>

          {/* Right Checklist Summary */}
          <div className="col-span-7 space-y-2.5">
            {[
              { icon: Smartphone, hi: 'स्क्रीन टच व रंग', en: 'Screen touch & colours', badgeHi: 'सामान्य', badgeEn: 'OK', tone: 'bg-emerald-50 text-emerald-700' },
              { icon: Camera, hi: 'फ्रंट व रियर कैमरा', en: 'Front & rear camera', badgeHi: 'सामान्य', badgeEn: 'OK', tone: 'bg-emerald-50 text-emerald-700' },
              { icon: Mic, hi: 'माइक व स्पीकर', en: 'Mic & speaker', badgeHi: 'सामान्य', badgeEn: 'OK', tone: 'bg-emerald-50 text-emerald-700' },
              { icon: Volume2, hi: 'वॉल्यूम व पावर बटन', en: 'Volume & power keys', badgeHi: 'सामान्य', badgeEn: 'OK', tone: 'bg-emerald-50 text-emerald-700' },
              { icon: BatteryCharging, hi: 'चार्जिंग पोर्ट', en: 'Charging port', badgeHi: 'नोट दर्ज', badgeEn: 'Noted', tone: 'bg-amber-50 text-amber-800' },
            ].map((row, idx) => {
              const Icon = row.icon
              return (
                <motion.div
                  key={row.en}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + idx * 0.06, duration: 0.35 }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#F5F7FB]/80 px-3 py-2"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-[#101B32]">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                    <span className="truncate">{lang === 'hi' ? row.hi : row.en}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${row.tone}`}>
                    {lang === 'hi' ? row.badgeHi : row.badgeEn}
                  </span>
                </motion.div>
              )
            })}

            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#101B32] px-3.5 py-2.5 text-white">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#38BDF8]" />
                <span className="text-[11px] font-semibold">
                  {lang === 'hi' ? 'दोहरे हस्ताक्षर + PDF' : 'Dual Signed + PDF'}
                </span>
              </div>
              <CheckCircle2 className="h-4 w-4 text-[#38BDF8]" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
