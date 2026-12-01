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
import { describe, expect, test } from 'vitest'

import { summarizeGroupVendors } from '../group-vendors'

const vendorNames = new Map<number, string>([
  [1, 'Gemini'],
  [2, 'DeepSeek'],
])

function model(
  overrides: Partial<{
    model_name: string
    vendor_id: number
    enable_groups: string[]
    status: number
  }>
) {
  return {
    model_name: 'gemini-2.5-flash',
    vendor_id: 0,
    enable_groups: ['default'],
    status: 1,
    ...overrides,
  }
}

describe('summarizeGroupVendors', () => {
  test('maps each model into every group it is enabled in', () => {
    const result = summarizeGroupVendors(
      [
        model({
          model_name: 'gemini-2.5-flash',
          enable_groups: ['default', 'vip'],
        }),
        model({
          model_name: 'gemini-2.5-flash-lite',
          enable_groups: ['default'],
        }),
      ],
      vendorNames
    )

    expect(result.get('default')).toEqual([
      {
        name: 'Gemini',
        models: ['gemini-2.5-flash', 'gemini-2.5-flash-lite'],
      },
    ])
    expect(result.get('vip')).toEqual([
      { name: 'Gemini', models: ['gemini-2.5-flash'] },
    ])
  })

  test('prefers the curated vendor name over the prefix classifier', () => {
    const result = summarizeGroupVendors(
      [model({ model_name: 'gemini-2.5-flash', vendor_id: 1 })],
      vendorNames
    )
    expect(result.get('default')).toEqual([
      { name: 'Gemini', models: ['gemini-2.5-flash'] },
    ])

    const custom = summarizeGroupVendors(
      [
        model({
          model_name: 'some-custom-model',
          vendor_id: 2,
          enable_groups: ['default'],
        }),
      ],
      vendorNames
    )
    expect(custom.get('default')).toEqual([
      { name: 'DeepSeek', models: ['some-custom-model'] },
    ])
  })

  test('falls back to the prefix classifier when no vendor record exists', () => {
    const result = summarizeGroupVendors(
      [
        model({ model_name: 'deepseek-chat', vendor_id: 0 }),
        model({ model_name: 'gpt-4o', vendor_id: 0 }),
        model({ model_name: 'unknown-model-xyz', vendor_id: 0 }),
      ],
      vendorNames
    )
    expect(result.get('default')).toEqual([
      { name: 'OpenAI', models: ['gpt-4o'] },
      { name: 'DeepSeek', models: ['deepseek-chat'] },
      { name: 'Other', models: ['unknown-model-xyz'] },
    ])
  })

  test('orders domestic vendors separately after the global vendors', () => {
    const result = summarizeGroupVendors(
      [
        model({ model_name: 'glm-4-flash', vendor_id: 0 }),
        model({ model_name: 'kimi-k2', vendor_id: 0 }),
        model({ model_name: 'claude-sonnet-4-5', vendor_id: 0 }),
        model({ model_name: 'minimax-m2', vendor_id: 0 }),
      ],
      vendorNames
    )
    expect(result.get('default')?.map((vendor) => vendor.name)).toEqual([
      'Anthropic',
      'Kimi',
      'GLM',
      'MiniMax',
    ])
  })

  test('skips disabled models, models without groups, and blank names', () => {
    const result = summarizeGroupVendors(
      [
        model({ model_name: 'gpt-4o', status: 0 }),
        model({ model_name: 'gpt-4o-mini', enable_groups: [] }),
        model({ model_name: '   ', enable_groups: ['default'] }),
      ],
      vendorNames
    )
    expect(result.size).toBe(0)
  })

  test('dedupes repeated models and returns an empty map for empty input', () => {
    const result = summarizeGroupVendors(
      [
        model({ model_name: 'gemini-2.5-flash' }),
        model({ model_name: 'gemini-2.5-flash' }),
      ],
      vendorNames
    )
    expect(result.get('default')).toEqual([
      { name: 'Gemini', models: ['gemini-2.5-flash'] },
    ])
    expect(summarizeGroupVendors([], vendorNames).size).toBe(0)
  })
})
