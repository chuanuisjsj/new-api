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
import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'

import type { QuotaDataItem } from '@/features/dashboard/types'

import {
  aggregateDailyTrend,
  aggregateTokenTrend,
  buildTrendSeriesValues,
  getQuotaUsageRatio,
} from '../overview-trend'

function unix(date: string): number {
  return dayjs(date).unix()
}

describe('aggregateDailyTrend', () => {
  it('aggregates counts and quota per day in ascending order', () => {
    const data: QuotaDataItem[] = [
      { created_at: unix('2026-12-01T10:00:00'), count: 3, quota: 100 },
      { created_at: unix('2026-12-01T15:00:00'), count: 2, quota: 50 },
      { created_at: unix('2026-11-30T09:00:00'), count: 4, quota: 200 },
    ]

    const points = aggregateDailyTrend(data, 3, unix('2026-12-01T12:00:00'))

    expect(points).toEqual([
      { time: '11-29', requests: 0, usage: 0 },
      { time: '11-30', requests: 4, usage: 200 },
      { time: '12-01', requests: 5, usage: 150 },
    ])
  })

  it('ignores items outside the window', () => {
    const data: QuotaDataItem[] = [
      { created_at: unix('2026-11-20T10:00:00'), count: 9, quota: 900 },
      { created_at: unix('2026-12-02T10:00:00'), count: 9, quota: 900 },
      { created_at: unix('2026-12-01T10:00:00'), count: 1, quota: 10 },
    ]

    const points = aggregateDailyTrend(data, 2, unix('2026-12-01T12:00:00'))

    expect(points).toEqual([
      { time: '11-30', requests: 0, usage: 0 },
      { time: '12-01', requests: 1, usage: 10 },
    ])
  })

  it('returns zero-filled points for empty data', () => {
    const points = aggregateDailyTrend([], 2, unix('2026-12-01T12:00:00'))

    expect(points).toEqual([
      { time: '11-30', requests: 0, usage: 0 },
      { time: '12-01', requests: 0, usage: 0 },
    ])
  })

  it('returns no points for a non-positive day count', () => {
    expect(aggregateDailyTrend([], 0)).toEqual([])
  })
})

describe('aggregateTokenTrend', () => {
  it('aggregates tokens and cache tokens per day in ascending order', () => {
    const data: QuotaDataItem[] = [
      {
        created_at: unix('2026-12-01T10:00:00'),
        token_used: 100,
        cache_read_tokens: 20,
        cache_creation_tokens: 5,
      },
      { created_at: unix('2026-12-01T15:00:00'), token_used: 50 },
      {
        created_at: unix('2026-11-30T09:00:00'),
        token_used: 200,
        cache_read_tokens: 10,
      },
    ]

    const points = aggregateTokenTrend(
      data,
      'day',
      3,
      unix('2026-12-01T12:00:00')
    )

    expect(points).toEqual([
      { time: '11-29', tokens: 0, cacheRead: 0, cacheCreation: 0 },
      { time: '11-30', tokens: 200, cacheRead: 10, cacheCreation: 0 },
      { time: '12-01', tokens: 150, cacheRead: 20, cacheCreation: 5 },
    ])
  })

  it('buckets by hour for hourly granularity', () => {
    const data: QuotaDataItem[] = [
      { created_at: unix('2026-12-01T10:00:00'), token_used: 7 },
      { created_at: unix('2026-12-01T15:30:00'), token_used: 3 },
    ]

    const points = aggregateTokenTrend(
      data,
      'hour',
      1,
      unix('2026-12-01T12:00:00')
    )

    expect(points).toHaveLength(24)
    expect(points[10]).toEqual({
      time: '12-01 10:00',
      tokens: 7,
      cacheRead: 0,
      cacheCreation: 0,
    })
    expect(points[15]).toEqual({
      time: '12-01 15:00',
      tokens: 3,
      cacheRead: 0,
      cacheCreation: 0,
    })
    expect(points[0]).toEqual({
      time: '12-01 00:00',
      tokens: 0,
      cacheRead: 0,
      cacheCreation: 0,
    })
  })

  it('returns no points for a non-positive day count', () => {
    expect(aggregateTokenTrend([], 'day', 0)).toEqual([])
  })
})

describe('buildTrendSeriesValues', () => {
  it('emits requests rows before usage rows at each time point', () => {
    const values = buildTrendSeriesValues(
      [
        { time: '11-30', requests: 4, usage: 200 },
        { time: '12-01', requests: 5, usage: 150 },
      ],
      'Requests',
      'Usage'
    )

    expect(values).toEqual([
      { Time: '11-30', Type: 'Requests', Value: 4 },
      { Time: '11-30', Type: 'Usage', Value: 200 },
      { Time: '12-01', Type: 'Requests', Value: 5 },
      { Time: '12-01', Type: 'Usage', Value: 150 },
    ])
  })
})

describe('getQuotaUsageRatio', () => {
  it('returns 0 when there is no quota at all', () => {
    expect(getQuotaUsageRatio(0, 0)).toBe(0)
  })

  it('returns the used share of the total', () => {
    expect(getQuotaUsageRatio(100, 300)).toBe(0.25)
  })

  it('clamps to 1 when everything is used and to 0 for negative input', () => {
    expect(getQuotaUsageRatio(100, 0)).toBe(1)
    expect(getQuotaUsageRatio(-10, 100)).toBe(0)
  })
})
