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

import { filterGroupsByModels } from '../group-model-filter'

const groups = [
  { value: 'auto', label: 'auto' },
  { value: 'default', label: 'default' },
  { value: 'vip', label: 'vip' },
]

const groupModels = new Map<string, readonly string[]>([
  ['auto', ['deepseek-chat', 'gpt-4o', 'kimi-k2']],
  ['default', ['deepseek-chat']],
  ['vip', ['deepseek-chat', 'gpt-4o', 'kimi-k2']],
])

describe('filterGroupsByModels', () => {
  test('returns every group when no model is selected', () => {
    expect(filterGroupsByModels(groups, groupModels, [])).toEqual(groups)
  })

  test('returns every group when every selected model is available in all of them', () => {
    expect(
      filterGroupsByModels(groups, groupModels, ['deepseek-chat'])
    ).toEqual(groups)
  })

  test('keeps only groups providing every selected model', () => {
    expect(filterGroupsByModels(groups, groupModels, ['gpt-4o'])).toEqual([
      { value: 'auto', label: 'auto' },
      { value: 'vip', label: 'vip' },
    ])
    expect(
      filterGroupsByModels(groups, groupModels, ['gpt-4o', 'kimi-k2'])
    ).toEqual([
      { value: 'auto', label: 'auto' },
      { value: 'vip', label: 'vip' },
    ])
  })

  test('returns no group when no group provides every selected model', () => {
    expect(
      filterGroupsByModels(groups, groupModels, ['gpt-4o', 'missing-model'])
    ).toEqual([])
  })

  test('keeps a group whose models are unknown instead of hiding it', () => {
    const partialModels = new Map<string, readonly string[]>([
      ['auto', ['deepseek-chat', 'gpt-4o', 'kimi-k2']],
      ['default', ['deepseek-chat']],
    ])
    expect(filterGroupsByModels(groups, partialModels, ['gpt-4o'])).toEqual([
      { value: 'auto', label: 'auto' },
      { value: 'vip', label: 'vip' },
    ])
  })

  test('returns every group when the model lookup has not loaded yet', () => {
    expect(filterGroupsByModels(groups, undefined, ['gpt-4o'])).toEqual(groups)
  })
})
