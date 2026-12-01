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
import { ChartPie } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { IconBadge } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useTheme } from '@/context/theme-provider'
import { getQuotaUsageRatio } from '@/features/dashboard/lib/overview-trend'
import { formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'
import { VCHART_OPTION } from '@/lib/vchart'

let themeManagerPromise: Promise<
  (typeof import('@visactor/vchart'))['ThemeManager']
> | null = null

interface QuotaRingPanelProps {
  usedQuota: number
  remainQuota: number
  loading?: boolean
}

export function QuotaRingPanel(props: QuotaRingPanelProps) {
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

  const usedLabel = t('Used')
  const remainingLabel = t('Remaining')
  const ratio = getQuotaUsageRatio(props.usedQuota, props.remainQuota)
  const percent = Math.round(ratio * 100)
  const hasData = props.usedQuota + props.remainQuota > 0
  const remainingColor = resolvedTheme === 'dark' ? '#334155' : '#e2e8f0'

  const chartKey = [
    'quota-ring',
    props.usedQuota,
    props.remainQuota,
    resolvedTheme,
  ].join('-')

  const legendRows = useMemo(
    () => [
      {
        key: 'used',
        label: usedLabel,
        value: formatQuota(props.usedQuota),
        dotClass: 'bg-[#5B8FF9]',
      },
      {
        key: 'remaining',
        label: remainingLabel,
        value: formatQuota(props.remainQuota),
        dotClass: cn('bg-[#e2e8f0] dark:bg-[#334155]'),
      },
    ],
    [props.remainQuota, props.usedQuota, remainingLabel, usedLabel]
  )

  let ringBody: ReactNode
  if (props.loading) {
    ringBody = (
      <Skeleton className='mx-auto size-[200px] rounded-full sm:size-[220px]' />
    )
  } else if (!hasData) {
    ringBody = (
      <div className='text-muted-foreground flex size-full items-center justify-center text-sm'>
        {t('No data available')}
      </div>
    )
  } else if (themeReady) {
    ringBody = (
      <VChart
        key={chartKey}
        spec={{
          type: 'pie',
          data: [
            {
              id: 'ringData',
              values: [
                { type: usedLabel, value: props.usedQuota },
                { type: remainingLabel, value: props.remainQuota },
              ],
            },
          ],
          outerRadius: 0.85,
          innerRadius: 0.72,
          padAngle: 1,
          valueField: 'value',
          categoryField: 'type',
          color: {
            type: 'ordinal',
            domain: [usedLabel, remainingLabel],
            range: ['#5B8FF9', remainingColor],
          },
          label: { visible: false },
          legends: { visible: false },
          indicator: {
            visible: true,
            trigger: 'none',
            title: {
              visible: true,
              text: `${percent}%`,
              style: { fontSize: 28, fontWeight: 'bold' },
            },
            content: {
              visible: true,
              text: usedLabel,
              style: { fontSize: 12 },
            },
          },
          tooltip: {
            mark: {
              content: [
                {
                  key: (datum: Record<string, unknown>) => datum?.type,
                  value: (datum: Record<string, unknown>) =>
                    formatQuota(Number(datum?.value) || 0),
                },
              ],
            },
          },
          background: { fill: 'transparent' },
          theme: resolvedTheme === 'dark' ? 'dark' : 'light',
          animation: true,
        }}
        option={VCHART_OPTION}
      />
    )
  }

  return (
    <div className='bg-card flex flex-col overflow-hidden rounded-2xl border shadow-xs'>
      <div className='flex items-center gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <IconBadge tone='success' size='sm'>
          <ChartPie />
        </IconBadge>
        <div className='text-sm font-semibold'>{t('Quota usage')}</div>
        <span className='text-muted-foreground text-xs'>
          {t('Total:')} {formatQuota(props.usedQuota + props.remainQuota)}
        </span>
      </div>

      <div className='flex flex-1 flex-col gap-2 p-3 sm:p-4'>
        <div className='h-[200px] sm:h-[220px]'>{ringBody}</div>

        <div className='grid grid-cols-2 gap-2'>
          {legendRows.map((row) => (
            <div
              key={row.key}
              className='bg-muted/40 flex items-center justify-between gap-2 rounded-xl px-3 py-2.5'
            >
              <span className='flex min-w-0 items-center gap-2'>
                <span
                  className={cn('size-2.5 shrink-0 rounded-full', row.dotClass)}
                  aria-hidden='true'
                />
                <span className='truncate text-xs font-medium'>
                  {row.label}
                </span>
              </span>
              <span
                className='shrink-0 truncate text-xs font-semibold tabular-nums'
                title={row.value}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
