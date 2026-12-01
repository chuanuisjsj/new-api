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
import type { Model } from '@/features/models/types'

import {
  getModelVendor,
  MODEL_VENDOR_LABELS,
  type ModelVendorId,
} from './vendor-models'

/**
 * One vendor's models inside a group, shown under a group option when the
 * user picks a group while creating an API key.
 */
export interface GroupVendorSummary {
  /** Vendor display name. */
  name: string
  /** Model names in this group for this vendor, in server order, deduped. */
  models: string[]
}

/**
 * Display order of vendors inside a group option. Domestic vendors are
 * shown as separate vendors here (unlike the vendor-card picker, which
 * merges them under one "Domestic models" card).
 */
const VENDOR_DISPLAY_ORDER: readonly ModelVendorId[] = [
  'openai',
  'anthropic',
  'gemini',
  'deepseek',
  'kimi',
  'glm',
  'minimax',
  'other',
]

type VendorEntry = {
  order: number
  summary: GroupVendorSummary
}

type ModelInput = Pick<
  Model,
  'model_name' | 'vendor_id' | 'enable_groups' | 'status'
>

/**
 * Derives per-group vendor/model summaries from the admin models list
 * (fetched with `include_channel_models`, so each model's `enable_groups`
 * is filled from live channels). Only enabled models are shown. A model's
 * vendor comes from its curated vendor record when available, otherwise
 * from the prefix-based classifier in `vendor-models.ts`.
 */
export function summarizeGroupVendors(
  models: ModelInput[],
  vendorNames: Map<number, string>
): Map<string, GroupVendorSummary[]> {
  const byGroup = new Map<string, Map<string, VendorEntry>>()

  for (const model of models) {
    if (model.status !== 1) continue
    const name = model.model_name?.trim()
    if (!name) continue
    const groups = model.enable_groups ?? []
    if (groups.length === 0) continue

    const classified = getModelVendor(name)
    const mappedName =
      model.vendor_id != null
        ? vendorNames.get(model.vendor_id)
        : undefined
    const vendorName = mappedName ?? MODEL_VENDOR_LABELS[classified]
    const order = mappedName
      ? VENDOR_DISPLAY_ORDER.length + (model.vendor_id ?? 0)
      : VENDOR_DISPLAY_ORDER.indexOf(classified)

    for (const group of groups) {
      let vendors = byGroup.get(group)
      if (!vendors) {
        vendors = new Map<string, VendorEntry>()
        byGroup.set(group, vendors)
      }
      let entry = vendors.get(vendorName)
      if (!entry) {
        entry = { order, summary: { name: vendorName, models: [] } }
        vendors.set(vendorName, entry)
      }
      entry.order = Math.min(entry.order, order)
      if (!entry.summary.models.includes(name)) {
        entry.summary.models.push(name)
      }
    }
  }

  const result = new Map<string, GroupVendorSummary[]>()
  for (const [group, vendors] of byGroup) {
    result.set(
      group,
      [...vendors.values()]
        .sort((a, b) => a.order - b.order)
        .map((entry) => entry.summary)
    )
  }
  return result
}
