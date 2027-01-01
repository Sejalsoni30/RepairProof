import { useCallback, useEffect, useState } from 'react'
import type { Language } from '../types/repair'

export function useSpeechGuidance(lang: Language) {
  const [supported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
  )
  const [speaking, setSpeaking] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceWarning, setVoiceWarning] = useState(false)

  useEffect(() => {
    if (!supported) return

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices()
      setVoices(list)
    }

    loadVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices)
      window.speechSynthesis.cancel()
    }
  }, [supported])

  const stop = useCallback(() => {
    if (!supported) return
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [supported])

  const speak = useCallback(
    (text: string) => {
      if (!supported) {
        setVoiceWarning(true)
        return
      }

      window.speechSynthesis.cancel()
      setVoiceWarning(false)

      const targetPrefix = lang === 'hi' ? 'hi' : 'en'
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === (lang === 'hi' ? 'hi-in' : 'en-in')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix))

      if (lang === 'hi' && voices.length > 0 && !matchedVoice) {
        // Still attempt speaking because some browsers provide OS Hindi fallback dynamically
        setVoiceWarning(true)
      }

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
      utterance.rate = lang === 'hi' ? 0.94 : 0.98
      utterance.pitch = 1
      if (matchedVoice) {
        utterance.voice = matchedVoice
      }

      utterance.onstart = () => setSpeaking(true)
      utterance.onend = () => setSpeaking(false)
      utterance.onerror = () => {
        setSpeaking(false)
        setVoiceWarning(true)
      }

      window.speechSynthesis.speak(utterance)
    },
    [supported, lang, voices],
  )

  return {
    supported,
    speaking,
    voiceWarning,
    hasPreferredVoice:
      voices.length === 0 ||
      voices.some((v) => v.lang.toLowerCase().startsWith(lang === 'hi' ? 'hi' : 'en')),
    speak,
    stop,
  }
}
