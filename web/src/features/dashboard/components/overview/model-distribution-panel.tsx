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

import { useThemeCustomization } from '@/context/theme-customization-provider'
import { useTheme } from '@/context/theme-provider'
import { processChartData } from '@/features/dashboard/lib/charts'
import {
  aggregateModelTotals,
  type ModelUsageRow,
} from '@/features/dashboard/lib/stats'
import type { QuotaDataItem } from '@/features/dashboard/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { useThemeRadiusPx } from '@/lib/theme-radius'
import type { TimeGranularity } from '@/lib/time'
import { VCHART_OPTION } from '@/lib/vchart'

let themeManagerPromise: Promise<
  (typeof import('@visactor/vchart'))['ThemeManager']
> | null = null

const TOP_MODELS = 5

interface ModelDistributionPanelProps {
  data: QuotaDataItem[]
  loading?: boolean
  timeGranularity?: TimeGranularity
}

export function ModelDistributionPanel(props: ModelDistributionPanelProps) {
  const { t, i18n } = useTranslation()
  const { resolvedTheme } = useTheme()
  const { customization } = useThemeCustomization()
  const chartRadius = useThemeRadiusPx(
    '--radius-md',
    `${customization.preset}:${customization.radius}`
  )
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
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

  const rows: ModelUsageRow[] = useMemo(
    () => aggregateModelTotals(props.loading ? [] : props.data).slice(0, TOP_MODELS),
    [props.data, props.loading]
  )

  const pieSpec = useMemo(() => {
    const { spec_pie } = processChartData(
      props.loading ? [] : props.data,
      props.timeGranularity ?? 'day',
      t,
      chartRadius
    )
    // The panel has its own heading; hide the chart's built-in title.
    return { ...spec_pie, title: { visible: false } }
  }, [props.data, props.loading, props.timeGranularity, t, chartRadius])

  const hasData = rows.length > 0
  const chartKey = [
    'model-distribution',
    props.data.length,
    resolvedTheme,
    customization.preset,
  ].join('-')

  let body: ReactNode
  if (props.loading) {
    body = <div className='bg-muted/40 h-[260px] animate-pulse' />
  } else if (!hasData) {
    body = (
      <p className='text-muted-foreground px-3 py-6 text-center text-sm sm:px-5'>
        {t('No data available')}
      </p>
    )
  } else {
    body = (
      <>
        <div className='mx-auto h-[260px] max-w-md px-2 pt-2'>
          {themeReady && (
            <VChart
              key={chartKey}
              spec={{
                ...pieSpec,
                theme: resolvedTheme === 'dark' ? 'dark' : 'light',
                background: 'transparent',
              }}
              option={VCHART_OPTION}
              style={{ height: '100%' }}
            />
          )}
        </div>

        <div className='overflow-x-auto border-t'>
          <table className='w-full min-w-[520px] text-sm'>
            <thead>
              <tr className='text-muted-foreground border-b text-left text-xs'>
                <th className='px-3 py-2.5 font-medium sm:px-5'>
                  {t('Model')}
                </th>
                <th className='px-3 py-2.5 text-right font-medium'>
                  {t('Requests')}
                </th>
                <th className='px-3 py-2.5 text-right font-medium'>
                  {t('Tokens')}
                </th>
                <th className='px-3 py-2.5 text-right font-medium'>
                  {t('Actual')}
                </th>
                <th className='px-3 py-2.5 pr-3 text-right font-medium sm:pr-5'>
                  {t('Standard')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.model} className='border-b last:border-b-0'>
                  <td className='max-w-0 truncate px-3 py-2.5 font-medium sm:px-5'>
                    {row.model}
                  </td>
                  <td className='px-3 py-2.5 text-right tabular-nums'>
                    {formatNumber(row.count, locale)}
                  </td>
                  <td className='px-3 py-2.5 text-right tabular-nums'>
                    {formatCompactNumber(row.tokens, locale)}
                  </td>
                  <td className='px-3 py-2.5 text-right tabular-nums'>
                    {formatQuota(row.quota)}
                  </td>
                  <td className='px-3 py-2.5 pr-3 text-right text-muted-foreground tabular-nums sm:pr-5'>
                    —
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  return (
    <section
      aria-label={t('Model distribution')}
      className='bg-card overflow-hidden rounded-2xl border shadow-xs'
    >
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <h3 className='text-sm font-semibold'>{t('Model distribution')}</h3>
      </div>

      {body}
    </section>
  )
}
