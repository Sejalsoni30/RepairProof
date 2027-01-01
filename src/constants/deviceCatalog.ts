export const OTHER_OPTION = '__other__'

export interface BrandCatalogEntry {
  brand: string
  models: readonly string[]
}

export const DEVICE_CATALOG: readonly BrandCatalogEntry[] = [
  {
    brand: 'Samsung',
    models: [
      'Galaxy S24 Ultra',
      'Galaxy S24',
      'Galaxy S23 Ultra',
      'Galaxy S23 FE',
      'Galaxy S23',
      'Galaxy S22',
      'Galaxy A55 5G',
      'Galaxy A54 5G',
      'Galaxy A35 5G',
      'Galaxy A34 5G',
      'Galaxy A25 5G',
      'Galaxy A15 5G',
      'Galaxy A14 5G',
      'Galaxy M35 5G',
      'Galaxy M34 5G',
      'Galaxy M15 5G',
      'Galaxy M14 5G',
      'Galaxy F55 5G',
      'Galaxy F54 5G',
      'Galaxy F15 5G',
    ],
  },
  {
    brand: 'Redmi',
    models: [
      'Note 13 Pro+ 5G',
      'Note 13 Pro 5G',
      'Note 13 5G',
      'Note 12 Pro+ 5G',
      'Note 12 Pro 5G',
      'Note 12 5G',
      'Note 11 Pro',
      'Note 11',
      'Note 10 Pro',
      '13C 5G',
      '13 5G',
      '12 5G',
      'A3',
      'A2',
      '9 Prime',
    ],
  },
  {
    brand: 'Xiaomi',
    models: [
      '14 Ultra',
      '14 Civi',
      '14',
      '13 Pro',
      '12 Pro 5G',
      '11i HyperCharge',
      '11 Lite NE 5G',
    ],
  },
  {
    brand: 'Apple',
    models: [
      'iPhone 16 Pro Max',
      'iPhone 16 Pro',
      'iPhone 16 Plus',
      'iPhone 16',
      'iPhone 15 Pro Max',
      'iPhone 15 Pro',
      'iPhone 15 Plus',
      'iPhone 15',
      'iPhone 14 Pro',
      'iPhone 14',
      'iPhone 13 Pro',
      'iPhone 13',
      'iPhone 12',
      'iPhone 11',
      'iPhone SE (3rd Gen)',
    ],
  },
  {
    brand: 'Vivo',
    models: [
      'V40 Pro',
      'V40',
      'V30 Pro',
      'V30',
      'V29 Pro',
      'V29',
      'T3 Ultra',
      'T3x 5G',
      'T3 5G',
      'T2 Pro 5G',
      'Y200e 5G',
      'Y200 5G',
      'Y28 5G',
      'Y18',
      'Y16',
      'X100 Pro',
      'X100',
    ],
  },
  {
    brand: 'OPPO',
    models: [
      'Reno 12 Pro 5G',
      'Reno 12 5G',
      'Reno 11 Pro 5G',
      'Reno 11 5G',
      'Reno 10 Pro 5G',
      'F27 Pro+ 5G',
      'F25 Pro 5G',
      'F23 5G',
      'A3 Pro 5G',
      'A79 5G',
      'A78 5G',
      'A59 5G',
      'A38',
      'K12x 5G',
    ],
  },
  {
    brand: 'Realme',
    models: [
      'GT 6T',
      'GT 6',
      '13 Pro+ 5G',
      '13 Pro 5G',
      '12 Pro+ 5G',
      '12 Pro 5G',
      '12 5G',
      '11 Pro+ 5G',
      '11 Pro 5G',
      'Narzo 70 Pro 5G',
      'Narzo 70x 5G',
      'Narzo 60 5G',
      'P1 Pro 5G',
      'P1 5G',
      'C67 5G',
      'C65 5G',
      'C55',
      'C53',
    ],
  },
  {
    brand: 'OnePlus',
    models: [
      '12R',
      '12',
      '11R 5G',
      '11 5G',
      '10R 5G',
      '10 Pro 5G',
      '9RT 5G',
      '9 Pro 5G',
      'Nord 4',
      'Nord 3 5G',
      'Nord CE 4 Lite 5G',
      'Nord CE 4',
      'Nord CE 3 Lite 5G',
      'Nord CE 3 5G',
      'Nord CE 2 Lite 5G',
    ],
  },
  {
    brand: 'Motorola',
    models: [
      'Edge 50 Ultra',
      'Edge 50 Pro',
      'Edge 50 Fusion',
      'Edge 40 Neo',
      'Edge 40',
      'Moto G85 5G',
      'Moto G84 5G',
      'Moto G64 5G',
      'Moto G54 5G',
      'Moto G45 5G',
      'Moto G34 5G',
      'Moto G24 Power',
      'Moto E14',
      'Razr 50 Ultra',
    ],
  },
  {
    brand: 'POCO',
    models: [
      'F6 5G',
      'X6 Pro 5G',
      'X6 5G',
      'X5 Pro 5G',
      'M6 Pro 5G',
      'M6 5G',
      'M5',
      'C65',
      'C61',
      'C55',
    ],
  },
  {
    brand: 'iQOO',
    models: [
      '12 5G',
      'Neo 9 Pro',
      'Neo 7 Pro',
      'Z9s Pro',
      'Z9s',
      'Z9x 5G',
      'Z9 5G',
      'Z7 Pro 5G',
      'Z7s 5G',
      'Z6 Lite 5G',
    ],
  },
  {
    brand: 'Google Pixel',
    models: [
      'Pixel 9 Pro XL',
      'Pixel 9 Pro',
      'Pixel 9',
      'Pixel 8a',
      'Pixel 8 Pro',
      'Pixel 8',
      'Pixel 7a',
      'Pixel 7 Pro',
      'Pixel 7',
      'Pixel 6a',
    ],
  },
  {
    brand: 'Nothing',
    models: [
      'Phone (2a) Plus',
      'Phone (2a)',
      'Phone (2)',
      'Phone (1)',
      'CMF Phone 1',
    ],
  },
  {
    brand: 'Infinix',
    models: [
      'GT 20 Pro',
      'Note 40 Pro 5G',
      'Note 40 5G',
      'Note 30 5G',
      'Hot 40i',
      'Hot 30 5G',
      'Zero 30 5G',
      'Smart 8',
    ],
  },
  {
    brand: 'Tecno',
    models: [
      'Camon 30 5G',
      'Camon 20 Pro 5G',
      'Pova 6 Pro 5G',
      'Pova 5 Pro 5G',
      'Spark 20 Pro 5G',
      'Spark 20',
      'Spark Go 2024',
    ],
  },
  {
    brand: 'Nokia',
    models: [
      'G42 5G',
      'G22',
      'C32',
      'C22',
      'X30 5G',
    ],
  },
  {
    brand: 'Honor',
    models: [
      '200 Pro 5G',
      '200 5G',
      '90 5G',
      'X9b 5G',
    ],
  },
  {
    brand: 'ASUS',
    models: [
      'ROG Phone 8',
      'ROG Phone 7',
      'Zenfone 10',
      'Zenfone 9',
    ],
  },
  {
    brand: 'Lava',
    models: [
      'Agni 3 5G',
      'Agni 2 5G',
      'Blaze Curve 5G',
      'Blaze 3 5G',
      'Blaze X 5G',
      'Storm 5G',
      'Yuva 3 Pro',
    ],
  },
] as const

export const ANDROID_VERSIONS: readonly string[] = [
  'Android 15',
  'Android 14',
  'Android 13',
  'Android 12',
  'Android 11',
  'Android 10',
  'Android 9',
  'iOS 18',
  'iOS 17',
  'iOS 16',
] as const

export function getBrandNames(): string[] {
  return DEVICE_CATALOG.map((entry) => entry.brand)
}

export function getModelsForBrand(brand: string): readonly string[] {
  const found = DEVICE_CATALOG.find((entry) => entry.brand === brand)
  return found ? found.models : []
}

export function isPresetBrand(brand: string): boolean {
  return DEVICE_CATALOG.some((entry) => entry.brand === brand)
}

export function isPresetModelForBrand(brand: string, model: string): boolean {
  return getModelsForBrand(brand).includes(model)
}

export function isPresetAndroidVersion(version: string): boolean {
  return ANDROID_VERSIONS.includes(version)
}
