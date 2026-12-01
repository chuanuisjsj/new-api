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
import { describe, expect, it } from 'vitest'

import type {
  FlowQuotaDataItem,
  QuotaDataItem,
} from '@/features/dashboard/types'

import { aggregateGroupUsage, aggregateModelTotals } from '../stats'

describe('aggregateModelTotals', () => {
  it('sums counts, tokens and quota per model, sorted by quota descending', () => {
    const data: QuotaDataItem[] = [
      { created_at: 1, model_name: 'gpt-4o-mini', count: 3, quota: 100, token_used: 50 },
      { created_at: 2, model_name: 'gpt-4o-mini', count: 2, quota: 50, token_used: 25 },
      { created_at: 3, model_name: 'claude-sonnet-4', count: 1, quota: 500, token_used: 10 },
    ]

    expect(aggregateModelTotals(data)).toEqual([
      { model: 'claude-sonnet-4', count: 1, tokens: 10, quota: 500 },
      { model: 'gpt-4o-mini', count: 5, tokens: 75, quota: 150 },
    ])
  })

  it('groups blank model names under Unknown and returns [] for empty data', () => {
    expect(
      aggregateModelTotals([{ created_at: 1, count: 1, quota: 10, token_used: 5 }])
    ).toEqual([{ model: 'Unknown', count: 1, tokens: 5, quota: 10 }])
    expect(aggregateModelTotals([])).toEqual([])
  })
})

describe('aggregateGroupUsage', () => {
  it('sums per group, falling back to channel name, sorted by quota descending', () => {
    const data: FlowQuotaDataItem[] = [
      { use_group: 'default', count: 2, quota: 100, token_used: 50 },
      { use_group: 'default', count: 1, quota: 50, token_used: 25 },
      { use_group: 'vip', count: 1, quota: 500, token_used: 10 },
      { use_group: '', channel_name: 'OpenAI', count: 1, quota: 5, token_used: 1 },
    ]

    expect(aggregateGroupUsage(data)).toEqual([
      { group: 'vip', count: 1, tokens: 10, quota: 500 },
      { group: 'default', count: 3, tokens: 75, quota: 150 },
      { group: 'OpenAI', count: 1, tokens: 1, quota: 5 },
    ])
  })

  it('returns [] for empty data', () => {
    expect(aggregateGroupUsage([])).toEqual([])
  })
})
