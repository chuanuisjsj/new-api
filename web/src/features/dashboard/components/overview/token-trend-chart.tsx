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
import { VChart } from '@visactor/react-vchart'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { useTheme } from '@/context/theme-provider'
import {
  aggregateTokenTrend,
  type TokenTrendPoint,
} from '@/features/dashboard/lib/overview-trend'
import type { QuotaDataItem } from '@/features/dashboard/types'
import { formatCompactNumber, formatNumber } from '@/lib/format'
import type { TimeGranularity } from '@/lib/time'
import { VCHART_OPTION } from '@/lib/vchart'

let themeManagerPromise: Promise<
  (typeof import('@visactor/vchart'))['ThemeManager']
> | null = null

interface TokenTrendChartProps {
  data: QuotaDataItem[]
  loading?: boolean
  dayCount?: number
  timeGranularity?: TimeGranularity
}

export function TokenTrendChart(props: TokenTrendChartProps) {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const [themeReady, setThemeReady] = useState(false)
  const themeManagerRef = useRef<
    (typeof import('@visactor/vchart'))['ThemeManager'] | null
  >(null)

  useEffect(() => {
    const updateTheme = async () => {
      setThemeReady(false)

      if (!themeManagerPromise) {
        themeManagerPromise = import('@visactor/vchart').then(
          (m) => m.ThemeManager
        )
      }

      const ThemeManager = await themeManagerPromise
      themeManagerRef.current = ThemeManager
      ThemeManager.setCurrentTheme(resolvedTheme === 'dark' ? 'dark' : 'light')
      setThemeReady(true)
    }

    updateTheme()
  }, [resolvedTheme])

  const dayCount = props.dayCount ?? 7
  const timeGranularity = props.timeGranularity ?? 'day'
  const tokensLabel = t('Tokens')
  const cacheReadLabel = t('Cache read')
  const cacheCreationLabel = t('Cache creation')

  const points: TokenTrendPoint[] = useMemo(
    () =>
      aggregateTokenTrend(
        props.loading ? [] : props.data,
        timeGranularity,
        dayCount
      ),
    [props.data, props.loading, timeGranularity, dayCount]
  )
  const hasData = points.some(
    (point) => point.tokens > 0 || point.cacheRead > 0 || point.cacheCreation > 0
  )

  const values = useMemo(
    () =>
      points.flatMap((point) => [
        { Time: point.time, Value: point.tokens, Type: tokensLabel },
        { Time: point.time, Value: point.cacheRead, Type: cacheReadLabel },
        {
          Time: point.time,
          Value: point.cacheCreation,
          Type: cacheCreationLabel,
        },
      ]),
    [points, tokensLabel, cacheReadLabel, cacheCreationLabel]
  )

  const chartKey = [
    'token-trend',
    points.length,
    hasData ? 'data' : 'empty',
    points.at(-1)?.tokens ?? 0,
    resolvedTheme,
  ].join('-')

  let chartBody: ReactNode
  if (props.loading) {
    chartBody = <Skeleton className='size-full rounded-xl' />
  } else if (!hasData) {
    chartBody = (
      <div className='text-muted-foreground flex size-full items-center justify-center text-sm'>
        {t('No data available')}
      </div>
    )
  } else if (themeReady) {
    chartBody = (
      <VChart
        key={chartKey}
        spec={{
          type: 'area',
          data: [{ id: 'trendData', values }],
          xField: 'Time',
          yField: 'Value',
          seriesField: 'Type',
          stack: false,
          legends: { visible: true, selectMode: 'single' },
          axes: [
            {
              orient: 'left',
              type: 'linear',
              label: {
                formatMethod: (value: number) => formatCompactNumber(value),
              },
            },
            { orient: 'bottom', type: 'band' },
          ],
          tooltip: {
            mark: {
              content: [
                {
                  key: (datum: Record<string, unknown>) => datum?.Type,
                  value: (datum: Record<string, unknown>) =>
                    formatNumber(Number(datum?.Value) || 0),
                },
              ],
            },
            dimension: {
              content: [
                {
                  key: (datum: Record<string, unknown>) => datum?.Type,
                  value: (datum: Record<string, unknown>) =>
                    Number(datum?.Value) || 0,
                },
              ],
              updateContent: (
                array: Array<{ key: string; value: string | number }>
              ) => {
                let sum = 0
                for (let i = 0; i < array.length; i++) {
                  const v = Number(array[i].value) || 0
                  sum += v
                  array[i].value = formatNumber(v)
                }
                array.unshift({
                  key: t('Total:'),
                  value: formatNumber(sum),
                })
                return array
              },
            },
          },
          area: {
            style: {
              fillOpacity: 0.08,
              curveType: 'monotone',
            },
          },
          line: {
            style: {
              lineWidth: 2,
              curveType: 'monotone',
            },
          },
          point: { visible: false },
          background: { fill: 'transparent' },
          animation: true,
        }}
        option={VCHART_OPTION}
      />
    )
  }

  return (
    <section
      aria-label={t('Token usage trend')}
      className='bg-card overflow-hidden rounded-2xl border shadow-xs'
    >
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <h3 className='text-sm font-semibold'>{t('Token usage trend')}</h3>
      </div>
      <div className='h-[260px] p-1.5 sm:h-72 sm:p-2'>{chartBody}</div>
    </section>
  )
}
