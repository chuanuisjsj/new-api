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
import { AreaChart } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { IconBadge } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useTheme } from '@/context/theme-provider'
import {
  aggregateDailyTrend,
  buildTrendSeriesValues,
} from '@/features/dashboard/lib/overview-trend'
import type { QuotaDataItem } from '@/features/dashboard/types'
import { formatNumber, formatQuota } from '@/lib/format'
import { VCHART_OPTION } from '@/lib/vchart'

let themeManagerPromise: Promise<
  (typeof import('@visactor/vchart'))['ThemeManager']
> | null = null

const TREND_DAY_COUNT = 7

interface UsageTrendChartProps {
  data: QuotaDataItem[]
  loading?: boolean
}

export function UsageTrendChart(props: UsageTrendChartProps) {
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

  const requestsLabel = t('Requests')
  const usageLabel = t('Usage')

  const points = useMemo(
    () => aggregateDailyTrend(props.loading ? [] : props.data, TREND_DAY_COUNT),
    [props.data, props.loading]
  )
  const hasData = points.some((point) => point.requests > 0 || point.usage > 0)
  const values = useMemo(
    () => buildTrendSeriesValues(points, requestsLabel, usageLabel),
    [points, requestsLabel, usageLabel]
  )

  const chartKey = [
    'trend',
    points.length,
    hasData ? 'data' : 'empty',
    points.at(-1)?.requests ?? 0,
    points.at(-1)?.usage ?? 0,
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
              seriesIndex: 0,
              type: 'linear',
              label: {
                formatMethod: (value: number) => formatNumber(value),
              },
            },
            {
              orient: 'right',
              seriesIndex: 1,
              type: 'linear',
              label: {
                formatMethod: (value: number) => formatQuota(value),
              },
            },
            { orient: 'bottom', type: 'band' },
          ],
          color: {
            type: 'ordinal',
            domain: [requestsLabel, usageLabel],
            range: ['#5B8FF9', '#5AD8A6'],
          },
          tooltip: {
            mark: {
              content: [
                {
                  key: (datum: Record<string, unknown>) => datum?.Type,
                  value: (datum: Record<string, unknown>) =>
                    datum?.Type === requestsLabel
                      ? formatNumber(Number(datum?.Value) || 0)
                      : formatQuota(Number(datum?.Value) || 0),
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
                array: Array<{
                  key: string
                  value: string | number
                }>
              ) => {
                array.sort(
                  (a, b) => (Number(b.value) || 0) - (Number(a.value) || 0)
                )
                for (let i = 0; i < array.length; i++) {
                  const raw = Number(array[i].value) || 0
                  array[i].value =
                    array[i].key === requestsLabel
                      ? formatNumber(raw)
                      : formatQuota(raw)
                }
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
          theme: resolvedTheme === 'dark' ? 'dark' : 'light',
          animation: true,
        }}
        option={VCHART_OPTION}
      />
    )
  }

  return (
    <div className='bg-card overflow-hidden rounded-2xl border shadow-xs'>
      <div className='flex items-center gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <IconBadge tone='info' size='sm'>
          <AreaChart />
        </IconBadge>
        <div className='text-sm font-semibold'>{t('Usage trend')}</div>
        <span className='text-muted-foreground text-xs'>
          {t('Last 7 days')}
        </span>
      </div>

      <div className='h-[280px] p-1.5 sm:h-80 sm:p-2'>{chartBody}</div>
    </div>
  )
}
