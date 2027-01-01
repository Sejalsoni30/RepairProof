import type { HardwareCheckEntry, HardwareChecklistMap, HardwareTestId } from '../types/repair'

export interface HardwareTestMeta {
  id: HardwareTestId
  order: number
  hasValueField?: boolean
  valueUnit?: string
  hi: {
    label: string
    shortInstruction: string
    voiceInstruction: string
    valueLabel?: string
    valuePlaceholder?: string
  }
  en: {
    label: string
    shortInstruction: string
    voiceInstruction: string
    valueLabel?: string
    valuePlaceholder?: string
  }
}

export const HARDWARE_TESTS: readonly HardwareTestMeta[] = [
  {
    id: 'screen_touch',
    order: 1,
    hi: {
      label: 'स्क्रीन टच',
      shortInstruction: 'स्क्रीन के सभी कोनों, बीच और किनारों पर उंगली चलाकर देखें कि टच हर जगह सही काम कर रहा है या नहीं।',
      voiceInstruction: 'अब अपने फोन की स्क्रीन पर चारों तरफ और बीच में उंगली चलाकर देखें। अगर कहीं टच काम नहीं कर रहा है या रुक रहा है, तो उसे दर्ज करें।',
    },
    en: {
      label: 'Screen touch',
      shortInstruction: 'Swipe and tap across all corners, edges, and the center of the screen to check touch response.',
      voiceInstruction: 'Please test your screen touch by tapping and swiping across all corners, edges, and the center. Record any dead zones or lag.',
    },
  },
  {
    id: 'display_colors',
    order: 2,
    hi: {
      label: 'डिस्प्ले के रंग',
      shortInstruction: 'सफेद, काले और रंगीन स्क्रीन पर ध्यान से देखें कि कोई लाइन, धब्बा, पीलापन या झिलमिलाहट तो नहीं है।',
      voiceInstruction: 'अब अपने फोन की स्क्रीन पर सभी रंग ध्यान से देखें। अगर कोई दिक्कत दिखाई दे, तो उसे दर्ज करें।',
    },
    en: {
      label: 'Display colours',
      shortInstruction: 'Look closely at white, dark, and bright screens for any lines, dead pixels, spots, tint, or flicker.',
      voiceInstruction: 'Now look carefully at all colours on your phone screen. If you notice any lines, spots, tint, or flicker, record it.',
    },
  },
  {
    id: 'front_camera',
    order: 3,
    hi: {
      label: 'फ्रंट कैमरा',
      shortInstruction: 'कैमरा ऐप खोलकर सेल्फी कैमरा जांचें। देखें कि तस्वीर साफ आ रही है और फोकस सही है।',
      voiceInstruction: 'अब कैमरा ऐप खोलें और फ्रंट यानी सेल्फी कैमरा जांचें। देखें कि फोटो साफ है या धुंधली। जो दिखे, उसे दर्ज करें।',
    },
    en: {
      label: 'Front camera',
      shortInstruction: 'Open the Camera app and switch to the front camera. Check preview clarity, blur, spots, or launch issues.',
      voiceInstruction: 'Open your Camera app and check the front selfie camera. Confirm whether the image looks clear and note any spots or blur.',
    },
  },
  {
    id: 'rear_camera',
    order: 4,
    hi: {
      label: 'रियर कैमरा',
      shortInstruction: 'पीछे का कैमरा खोलकर दूर और पास की चीज़ पर फोकस करके देखें। उपलब्ध लेंस भी जांच लें।',
      voiceInstruction: 'अब फोन के पीछे वाला कैमरा जांचें। किसी दूर और पास की चीज़ पर फोकस करें और देखें कि तस्वीर साफ है या नहीं।',
    },
    en: {
      label: 'Rear camera',
      shortInstruction: 'Open the rear camera and test focus on nearby and distant objects. Check extra lenses if available.',
      voiceInstruction: 'Test your rear camera by focusing on nearby and distant objects. Check if the lens preview is clear and working normally.',
    },
  },
  {
    id: 'microphone',
    order: 5,
    hi: {
      label: 'माइक्रोफ़ोन',
      shortInstruction: 'वॉइस रिकॉर्डर में कुछ सेकंड अपनी आवाज़ रिकॉर्ड करके सुनें कि आवाज़ साफ और सही आ रही है।',
      voiceInstruction: 'अब वॉइस रिकॉर्डर में थोड़ा बोलकर रिकॉर्ड करें और वापस सुनें। देखें कि आपकी आवाज़ साफ सुनाई दे रही है या नहीं।',
    },
    en: {
      label: 'Microphone',
      shortInstruction: 'Record a short voice clip using your phone recorder and play it back to verify voice clarity and volume.',
      voiceInstruction: 'Record a short voice note using your phone recorder app and play it back to confirm your voice sounds clear.',
    },
  },
  {
    id: 'speaker',
    order: 6,
    hi: {
      label: 'स्पीकर',
      shortInstruction: 'रिंगटोन या कोई ऑडियो चलाकर जांचें कि आवाज़ साफ है और कोई फटी हुई या धीमी आवाज़ तो नहीं है।',
      voiceInstruction: 'अब रिंगटोन या कोई गाना चलाकर अपने फोन का स्पीकर सुनें। देखें कि आवाज़ साफ है या कहीं फट रही है।',
    },
    en: {
      label: 'Speaker',
      shortInstruction: 'Play a ringtone or audio clip at moderate volume to check clarity, loudness, and distortion.',
      voiceInstruction: 'Play a ringtone or audio clip and listen to your speaker. Record if the sound is distorted, low, or not working.',
    },
  },
  {
    id: 'vibration',
    order: 7,
    hi: {
      label: 'वाइब्रेशन',
      shortInstruction: 'फोन को साइलेंट/वाइब्रेट मोड पर करके जांचें कि वाइब्रेशन मोटर सही से काम कर रही है।',
      voiceInstruction: 'अब फोन को वाइब्रेट मोड पर बदलें या कॉल/अलार्म टेस्ट करें और महसूस करें कि फोन ठीक से वाइब्रेट कर रहा है या नहीं।',
    },
    en: {
      label: 'Vibration',
      shortInstruction: 'Toggle silent/vibrate mode or trigger a haptic tap to verify the vibration motor responds properly.',
      voiceInstruction: 'Switch your phone to vibrate mode or test haptic feedback to check whether vibration works normally.',
    },
  },
  {
    id: 'volume_buttons',
    order: 8,
    hi: {
      label: 'वॉल्यूम बटन',
      shortInstruction: 'आवाज़ बढ़ाने (+) और घटाने (−) दोनों बटन दबाकर देखें कि वे आराम से दब रहे हैं और असर दिख रहा है।',
      voiceInstruction: 'अब वॉल्यूम बढ़ाने और घटाने वाले दोनों बटन दबाकर देखें। जांचें कि दोनों बटन सही और सहज काम कर रहे हैं।',
    },
    en: {
      label: 'Volume buttons',
      shortInstruction: 'Press both volume up and volume down buttons to confirm tactile click and on-screen volume change.',
      voiceInstruction: 'Press both the volume up and volume down buttons to confirm they click properly and adjust the sound level.',
    },
  },
  {
    id: 'power_button',
    order: 9,
    hi: {
      label: 'पावर बटन',
      shortInstruction: 'पावर बटन दबाकर स्क्रीन लॉक और ऑन करके देखें कि बटन ढीला या अटक तो नहीं रहा।',
      voiceInstruction: 'अब पावर बटन से फोन की स्क्रीन बंद और चालू करके देखें। अगर बटन ढीला लगे या देर से काम करे, तो उसे दर्ज करें।',
    },
    en: {
      label: 'Power button',
      shortInstruction: 'Press the power button to lock and wake the screen. Check for stiffness, looseness, or delayed response.',
      voiceInstruction: 'Press the power button to lock and wake your screen. Note if the button feels loose, stuck, or unresponsive.',
    },
  },
  {
    id: 'charging',
    order: 10,
    hi: {
      label: 'चार्जिंग',
      shortInstruction: 'चार्जर लगाकर देखें कि स्क्रीन पर चार्जिंग का निशान आता है और पिन ढीली तो नहीं है।',
      voiceInstruction: 'अब फोन में चार्जर लगाकर जांचें कि चार्जिंग शुरू हो रही है या नहीं, और पोर्ट ढीला तो नहीं है।',
    },
    en: {
      label: 'Charging',
      shortInstruction: 'Connect a charger and check if the charging indicator appears steadily without port looseness.',
      voiceInstruction: 'Connect a charger to verify the phone begins charging reliably and note if the charging port feels loose.',
    },
  },
  {
    id: 'battery_level',
    order: 11,
    hasValueField: true,
    valueUnit: '%',
    hi: {
      label: 'बैटरी स्तर',
      shortInstruction: 'फोन के ऊपर दिख रहा बैटरी प्रतिशत देखें और नीचे लिखें। यह केवल उपयोगकर्ता द्वारा दर्ज जानकारी है।',
      voiceInstruction: 'अब अपने फोन की स्क्रीन पर ऊपर दिख रहा बैटरी प्रतिशत देखें और नीचे लिखें।',
      valueLabel: 'देखा गया बैटरी प्रतिशत (%)',
      valuePlaceholder: 'जैसे: 68%',
    },
    en: {
      label: 'Battery level',
      shortInstruction: 'Check the battery percentage shown in your phone status bar and enter it below (user-reported).',
      voiceInstruction: 'Check the battery percentage displayed at the top of your phone screen and enter it below.',
      valueLabel: 'Observed battery level (%)',
      valuePlaceholder: 'e.g. 68%',
    },
  },
  {
    id: 'battery_temperature',
    order: 12,
    hasValueField: true,
    hi: {
      label: 'बैटरी तापमान',
      shortInstruction: 'हाथ से छूकर या फोन की जानकारी देखकर बताएं कि फोन सामान्य है या असामान्य रूप से गर्म लग रहा है।',
      voiceInstruction: 'अब ध्यान से महसूस करें कि फोन सामान्य तापमान पर है या ज़्यादा गर्म लग रहा है। अपनी जानकारी नीचे दर्ज करें।',
      valueLabel: 'तापमान की स्थिति / मान',
      valuePlaceholder: 'जैसे: सामान्य या 36°C (यदि ज्ञात हो)',
    },
    en: {
      label: 'Battery temperature',
      shortInstruction: 'Note whether the phone feels normal or unusually warm to touch (or enter value if known from device settings).',
      voiceInstruction: 'Check whether the phone feels at a normal temperature or unusually warm, and record your observation below.',
      valueLabel: 'Observed warmth / temperature',
      valuePlaceholder: 'e.g. Normal or 36°C (if known)',
    },
  },
] as const

export const HARDWARE_TEST_IDS: readonly HardwareTestId[] = HARDWARE_TESTS.map((t) => t.id)

export function createEmptyHardwareEntry(): HardwareCheckEntry {
  return {
    status: null,
    notes: '',
    skipReason: '',
    measuredValue: '',
  }
}

export function createEmptyHardwareMap(): HardwareChecklistMap {
  return {
    screen_touch: createEmptyHardwareEntry(),
    display_colors: createEmptyHardwareEntry(),
    front_camera: createEmptyHardwareEntry(),
    rear_camera: createEmptyHardwareEntry(),
    microphone: createEmptyHardwareEntry(),
    speaker: createEmptyHardwareEntry(),
    vibration: createEmptyHardwareEntry(),
    volume_buttons: createEmptyHardwareEntry(),
    power_button: createEmptyHardwareEntry(),
    charging: createEmptyHardwareEntry(),
    battery_level: createEmptyHardwareEntry(),
    battery_temperature: createEmptyHardwareEntry(),
  }
}
