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
import { formatChartTime } from '@/lib/time'

export interface OverviewTrendPoint {
  time: string
  requests: number
  usage: number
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
