/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
/**
 * Groups model ids by upstream vendor so the API key form can present a
 * vendor-card picker ("click a vendor, then pick its models") instead of
 * one long flat model list. Matching is prefix-based and case-insensitive;
 * anything unrecognized falls into the "other" bucket.
 */

export type ModelVendorId =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'deepseek'
  | 'kimi'
  | 'glm'
  | 'minimax'
  | 'other'

/** Vendors grouped under the shared "Domestic models" card. */
export type DomesticVendorId = 'deepseek' | 'kimi' | 'glm' | 'minimax'

/** Top-level cards shown in the picker. Domestic vendors share one card. */
export type VendorCardId =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'domestic'
  | 'other'

export interface VendorSubGroup {
  id: DomesticVendorId
  models: string[]
}

export interface VendorCardGroup {
  id: VendorCardId
  /** All models on this card, in the order they arrived. */
  models: string[]
  /** Domestic card only: the card's models split by vendor. */
  subVendors?: VendorSubGroup[]
}

export const DOMESTIC_VENDORS: readonly DomesticVendorId[] = [
  'deepseek',
  'kimi',
  'glm',
  'minimax',
]

const VENDOR_PREFIXES: Readonly<
  Record<Exclude<ModelVendorId, 'other'>, readonly string[]>
> = {
  openai: [
    'gpt-',
    'o1',
    'o3',
    'o4',
    'chatgpt',
    'dall-e',
    'whisper',
    'tts-',
    'text-embedding',
    'gpt-image',
    'sora',
    'codex',
  ],
  anthropic: ['claude-'],
  gemini: ['gemini-', 'gemma-', 'imagen-', 'veo-'],
  deepseek: ['deepseek-'],
  kimi: ['kimi-', 'moonshot-'],
  glm: ['glm-', 'chatglm'],
  minimax: ['minimax-', 'abab-'],
}

const VENDOR_CARD_ORDER: readonly VendorCardId[] = [
  'openai',
  'anthropic',
  'gemini',
  'domestic',
  'other',
]

/** Brand display names. Brand names are literal and not translated. */
export const MODEL_VENDOR_LABELS: Record<ModelVendorId, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
  deepseek: 'DeepSeek',
  kimi: 'Kimi',
  glm: 'GLM',
  minimax: 'MiniMax',
  other: 'Other',
}

function normalizeModelName(model: string): string {
  let name = model.trim().toLowerCase()
  const slash = name.lastIndexOf('/')
  if (slash >= 0) name = name.slice(slash + 1)
  const cut = name.search(/[\s(]/)
  if (cut >= 0) name = name.slice(0, cut)
  return name
}

export function getModelVendor(model: string): ModelVendorId {
  const name = normalizeModelName(model)
  if (!name) return 'other'
  for (const [vendor, prefixes] of Object.entries(VENDOR_PREFIXES) as [
    Exclude<ModelVendorId, 'other'>,
    readonly string[],
  ][]) {
    if (prefixes.some((prefix) => name.startsWith(prefix))) return vendor
  }
  return 'other'
}

function isDomesticVendor(vendor: ModelVendorId): vendor is DomesticVendorId {
  return (DOMESTIC_VENDORS as readonly ModelVendorId[]).includes(vendor)
}

function vendorToCard(vendor: ModelVendorId): VendorCardId {
  switch (vendor) {
    case 'deepseek':
    case 'kimi':
    case 'glm':
    case 'minimax':
      return 'domestic'
    default:
      return vendor
  }
}

/**
 * Splits a flat model list into vendor cards, keeping only cards that have
 * at least one model. Cards come back in display order; models keep their
 * original order inside each card.
 */
export function groupModelsByVendor(models: string[]): VendorCardGroup[] {
  const cards = new Map<VendorCardId, VendorCardGroup>()
  for (const cardId of VENDOR_CARD_ORDER) {
    cards.set(cardId, { id: cardId, models: [] })
  }

  for (const model of models) {
    const vendor = getModelVendor(model)
    const cardId = vendorToCard(vendor)
    const card = cards.get(cardId)
    if (!card) continue
    if (!card.models.includes(model)) card.models.push(model)
    if (cardId === 'domestic' && isDomesticVendor(vendor)) {
      card.subVendors = card.subVendors ?? []
      let sub = card.subVendors.find((item) => item.id === vendor)
      if (!sub) {
        sub = { id: vendor, models: [] }
        card.subVendors.push(sub)
      }
      if (!sub.models.includes(model)) sub.models.push(model)
    }
  }

  const result: VendorCardGroup[] = []
  for (const cardId of VENDOR_CARD_ORDER) {
    const card = cards.get(cardId)
    if (!card || card.models.length === 0) continue
    if (card.subVendors) {
      card.subVendors.sort(
        (a, b) =>
          DOMESTIC_VENDORS.indexOf(a.id) - DOMESTIC_VENDORS.indexOf(b.id)
      )
    }
    result.push(card)
  }
  return result
}
