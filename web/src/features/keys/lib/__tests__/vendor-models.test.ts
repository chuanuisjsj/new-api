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

import { getModelVendor, groupModelsByVendor } from '../vendor-models'

describe('getModelVendor', () => {
  test('matches OpenAI models by prefix', () => {
    expect(getModelVendor('gpt-4o')).toBe('openai')
    expect(getModelVendor('gpt-4o-mini')).toBe('openai')
    expect(getModelVendor('o1-mini')).toBe('openai')
    expect(getModelVendor('o3')).toBe('openai')
    expect(getModelVendor('chatgpt-4o-latest')).toBe('openai')
    expect(getModelVendor('dall-e-3')).toBe('openai')
    expect(getModelVendor('text-embedding-3-small')).toBe('openai')
  })

  test('matches Anthropic models by prefix', () => {
    expect(getModelVendor('claude-sonnet-4-5')).toBe('anthropic')
    expect(getModelVendor('claude-3-5-haiku-20241022')).toBe('anthropic')
  })

  test('matches Google models by prefix', () => {
    expect(getModelVendor('gemini-2.5-flash')).toBe('gemini')
    expect(getModelVendor('gemini-2.5-flash-lite')).toBe('gemini')
    expect(getModelVendor('gemma-3-27b')).toBe('gemini')
  })

  test('matches domestic vendors by prefix', () => {
    expect(getModelVendor('deepseek-chat')).toBe('deepseek')
    expect(getModelVendor('deepseek-reasoner')).toBe('deepseek')
    expect(getModelVendor('kimi-k2')).toBe('kimi')
    expect(getModelVendor('moonshot-v1-8k')).toBe('kimi')
    expect(getModelVendor('glm-4-flash')).toBe('glm')
    expect(getModelVendor('glm-4.5')).toBe('glm')
    expect(getModelVendor('MiniMax-M2')).toBe('minimax')
    expect(getModelVendor('abab-6.5')).toBe('minimax')
  })

  test('is case-insensitive and tolerates provider prefixes and suffixes', () => {
    expect(getModelVendor('GPT-4o')).toBe('openai')
    expect(getModelVendor('openai/gpt-4o-mini')).toBe('openai')
    expect(getModelVendor('DeepSeek-Chat (free)')).toBe('deepseek')
  })

  test('falls back to other for unknown models and empty names', () => {
    expect(getModelVendor('qwen-plus')).toBe('other')
    expect(getModelVendor('llama-3.1-70b')).toBe('other')
    expect(getModelVendor('')).toBe('other')
    expect(getModelVendor('   ')).toBe('other')
  })
})

describe('groupModelsByVendor', () => {
  test('groups models into vendor cards in display order', () => {
    const groups = groupModelsByVendor([
      'deepseek-chat',
      'gpt-4o',
      'gemini-2.5-flash',
      'claude-sonnet-4-5',
      'qwen-plus',
      'gpt-4o-mini',
    ])

    expect(groups.map((group) => group.id)).toEqual([
      'openai',
      'anthropic',
      'gemini',
      'domestic',
      'other',
    ])
    expect(groups.find((group) => group.id === 'openai')?.models).toEqual([
      'gpt-4o',
      'gpt-4o-mini',
    ])
    expect(groups.find((group) => group.id === 'other')?.models).toEqual([
      'qwen-plus',
    ])
  })

  test('merges domestic vendors into one card with sub-vendor splits', () => {
    const groups = groupModelsByVendor([
      'glm-4-flash',
      'deepseek-chat',
      'kimi-k2',
      'deepseek-reasoner',
      'minimax-m2',
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0]?.id).toBe('domestic')
    expect(groups[0]?.models).toEqual([
      'glm-4-flash',
      'deepseek-chat',
      'kimi-k2',
      'deepseek-reasoner',
      'minimax-m2',
    ])
    expect(groups[0]?.subVendors?.map((sub) => sub.id)).toEqual([
      'deepseek',
      'kimi',
      'glm',
      'minimax',
    ])
    expect(
      groups[0]?.subVendors?.find((sub) => sub.id === 'deepseek')?.models
    ).toEqual(['deepseek-chat', 'deepseek-reasoner'])
  })

  test('omits cards without models and dedupes repeated model ids', () => {
    const groups = groupModelsByVendor([
      'gemini-2.5-flash',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0]?.id).toBe('gemini')
    expect(groups[0]?.models).toEqual([
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ])
  })

  test('returns no cards for an empty model list', () => {
    expect(groupModelsByVendor([])).toEqual([])
  })
})
