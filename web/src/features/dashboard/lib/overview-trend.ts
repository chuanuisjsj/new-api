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

import type { QuotaDataItem } from '@/features/dashboard/types'
import { formatChartTime, type TimeGranularity } from '@/lib/time'

export interface OverviewTrendPoint {
  time: string
  requests: number
  usage: number
}

/** One time bucket of token usage for the token trend chart. */
export interface TokenTrendPoint {
  time: string
  tokens: number
  cacheRead: number
  cacheCreation: number
}

const GRANULARITY_STEPS: Record<TimeGranularity, { unit: 'hour' | 'day' | 'week'; amount: number }> = {
  hour: { unit: 'hour', amount: 1 },
  day: { unit: 'day', amount: 1 },
  week: { unit: 'week', amount: 1 },
}

/**
 * Aggregate quota log items into one point per time bucket for the last
 * `dayCount` days (ending today). Buckets without data are zero-filled so
 * the trend line always covers the whole window in ascending order.
 */
export function aggregateTokenTrend(
  data: QuotaDataItem[],
  granularity: TimeGranularity,
  dayCount: number,
  endTimestamp?: number
): TokenTrendPoint[] {
  if (dayCount <= 0) return []

  const step = GRANULARITY_STEPS[granularity]
  const end = dayjs(
    (endTimestamp ?? Math.floor(Date.now() / 1000)) * 1000
  ).startOf('day')
  const windowStart = end.subtract(dayCount - 1, 'day')
  const windowEndExclusive = end.add(1, 'day').unix()

  const buckets = new Map<
    string,
    {
      tokens: number
      cacheRead: number
      cacheCreation: number
      firstTimestamp: number
    }
  >()
  for (const item of data) {
    const timestamp = Number(item.created_at) || 0
    if (timestamp < windowStart.unix() || timestamp >= windowEndExclusive) {
      continue
    }
    const label = formatChartTime(timestamp, granularity)
    const bucket = buckets.get(label) ?? {
      tokens: 0,
      cacheRead: 0,
      cacheCreation: 0,
      firstTimestamp: timestamp,
    }
    bucket.tokens += Number(item.token_used) || 0
    bucket.cacheRead += Number(item.cache_read_tokens) || 0
    bucket.cacheCreation += Number(item.cache_creation_tokens) || 0
    bucket.firstTimestamp = Math.min(bucket.firstTimestamp, timestamp)
    buckets.set(label, bucket)
  }

  // Zero-fill the window from the cursor so the axis always covers the
  // whole range, then merge in any data buckets whose labels the cursor
  // did not produce (weekly buckets need not start on the cursor grid).
  // Points are ordered by their bucket time so the line stays ascending.
  const pointsByTime = new Map<number, TokenTrendPoint>()
  let cursor = windowStart
  while (cursor.unix() < windowEndExclusive) {
    const label = formatChartTime(cursor.unix(), granularity)
    const bucket = buckets.get(label)
    pointsByTime.set(cursor.unix(), {
      time: label,
      tokens: bucket?.tokens ?? 0,
      cacheRead: bucket?.cacheRead ?? 0,
      cacheCreation: bucket?.cacheCreation ?? 0,
    })
    cursor = cursor.add(step.amount, step.unit)
  }
  for (const [label, bucket] of buckets) {
    const exists = [...pointsByTime.values()].some(
      (point) => point.time === label
    )
    if (exists) continue
    pointsByTime.set(bucket.firstTimestamp, {
      time: label,
      tokens: bucket.tokens,
      cacheRead: bucket.cacheRead,
      cacheCreation: bucket.cacheCreation,
    })
  }
  return [...pointsByTime.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, point]) => point)
}

export interface TrendSeriesValue {
  Time: string
  Type: string
  Value: number
}

/**
 * Aggregate quota log items into one point per day for the last `dayCount`
 * days (ending today). Days without data are zero-filled so the trend line
 * always has exactly `dayCount` points in ascending order.
 */
export function aggregateDailyTrend(
  data: QuotaDataItem[],
  dayCount: number,
  endTimestamp?: number
): OverviewTrendPoint[] {
  if (dayCount <= 0) return []

  const end = dayjs(
    (endTimestamp ?? Math.floor(Date.now() / 1000)) * 1000
  ).startOf('day')
  const windowStart = end.subtract(dayCount - 1, 'day')
  const windowEndExclusive = end.add(1, 'day').unix()

  const buckets = new Map<string, { requests: number; usage: number }>()
  for (const item of data) {
    const timestamp = Number(item.created_at) || 0
    if (timestamp < windowStart.unix() || timestamp >= windowEndExclusive) {
      continue
    }
    const label = formatChartTime(timestamp, 'day')
    const bucket = buckets.get(label) ?? { requests: 0, usage: 0 }
    bucket.requests += Number(item.count) || 0
    bucket.usage += Number(item.quota) || 0
    buckets.set(label, bucket)
  }

  const points: OverviewTrendPoint[] = []
  for (let index = 0; index < dayCount; index++) {
    const day = windowStart.add(index, 'day')
    const label = formatChartTime(day.unix(), 'day')
    const bucket = buckets.get(label)
    points.push({
      time: label,
      requests: bucket?.requests ?? 0,
      usage: bucket?.usage ?? 0,
    })
  }
  return points
}

/**
 * Flatten daily trend points into the two-series rows a VChart area chart
 * expects. Requests rows come first at each time point so the requests
 * series is always series index 0 (left axis) and usage is index 1
 * (right axis).
 */
export function buildTrendSeriesValues(
  points: OverviewTrendPoint[],
  requestsLabel: string,
  usageLabel: string
): TrendSeriesValue[] {
  const values: TrendSeriesValue[] = []
  for (const point of points) {
    values.push({
      Time: point.time,
      Type: requestsLabel,
      Value: point.requests,
    })
    values.push({ Time: point.time, Type: usageLabel, Value: point.usage })
  }
  return values
}

/** Used quota as a share of used + remaining, clamped to [0, 1]. */
export function getQuotaUsageRatio(used: number, remain: number): number {
  const total = used + remain
  if (total <= 0) return 0
  return Math.min(1, Math.max(0, used / total))
}
