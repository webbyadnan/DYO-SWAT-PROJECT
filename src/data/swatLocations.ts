import type { FormOption } from './formsData'

export interface SwatLocationOptions {
  tehsils: FormOption[]
  localitiesByTehsil: Record<string, FormOption[]>
}

const localities: Record<string, string[]> = {
  Babuzai: ['Mingora', 'Saidu Sharif', 'Fizagat', 'Marghazar', 'Qambar', 'Kanju Township'],
  Bahrain: ['Bahrain', 'Madyan', 'Kalam', 'Utror', 'Gabral'],
  Barikot: ['Barikot', 'Shamozai', 'Ghaligay', 'Kota', 'Najigram'],
  Charbagh: ['Charbagh', 'Gulibagh', 'Taligram', 'Manglawar'],
  Kabal: ['Kabal', 'Kanju', 'Deolai', 'Hazara', 'Shah Dherai'],
  'Khwaza Khela': ['Khwaza Khela', 'Fatehpur', 'Shin', 'Galegay'],
  Matta: ['Matta', 'Chuprial', 'Sakhra', 'Shamozai Matta'],
}

export const defaultSwatLocations: SwatLocationOptions = {
  tehsils: Object.keys(localities).map((label) => ({ value: label, label })),
  localitiesByTehsil: Object.fromEntries(Object.entries(localities).map(([tehsil, entries]) => [
    tehsil,
    entries.map((label) => ({ value: label, label })),
  ])),
}
