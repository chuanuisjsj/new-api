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
  test('returns only groups with at least one proven model when no model is selected', () => {
    const withEmpty = new Map(groupModels)
    withEmpty.set('default', [])
    expect(
      filterGroupsByModels(
        [...groups, { value: 'empty', label: 'empty' }],
        new Map([...withEmpty, ['empty', []]]),
        []
      )
    ).toEqual([
      { value: 'auto', label: 'auto' },
      { value: 'vip', label: 'vip' },
    ])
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

  test('drops a group whose models are unknown instead of keeping it', () => {
    const partialModels = new Map<string, readonly string[]>([
      ['auto', ['deepseek-chat', 'gpt-4o', 'kimi-k2']],
      ['default', ['deepseek-chat']],
    ])
    expect(filterGroupsByModels(groups, partialModels, ['gpt-4o'])).toEqual([
      { value: 'auto', label: 'auto' },
    ])
  })

  test('drops a group with no proven models even when nothing is selected', () => {
    const withEmpty = new Map(groupModels)
    withEmpty.set('default', [])
    expect(filterGroupsByModels(groups, withEmpty, [])).toEqual([
      { value: 'auto', label: 'auto' },
      { value: 'vip', label: 'vip' },
    ])
  })

  test('returns no group when the model lookup has not loaded yet', () => {
    expect(filterGroupsByModels(groups, undefined, ['gpt-4o'])).toEqual([])
    expect(filterGroupsByModels(groups, undefined, [])).toEqual([])
  })
})
