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
import { Activity, Coins, Flame, KeyRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { StaggerContainer, StaggerItem } from '@/components/page-transition'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

import { StatCard } from '../ui/stat-card'

const TONE_TOP_BAR_CLASSES: Record<
  'accent-1' | 'accent-2' | 'accent-3',
  string
> = {
  'accent-1': 'from-overview-accent-1 via-overview-accent-1/50 to-transparent',
  'accent-2': 'from-overview-accent-2 via-overview-accent-2/50 to-transparent',
  'accent-3': 'from-overview-accent-3 via-overview-accent-3/50 to-transparent',
}

const TONES = ['accent-1', 'accent-2', 'accent-3'] as const

interface BigScreenKpisProps {
  todayRequests: number
  todayUsageDisplay: string
  totalRequests: number
  totalUsedDisplay: string
  remainQuotaDisplay: string
  usedRatio: number
  tokenTotal: number
  tokenEnabled: number
  requestsSparkline: number[]
  usageSparkline: number[]
  loading: boolean
}

export function BigScreenKpis(props: BigScreenKpisProps) {
  const { t } = useTranslation()

  const items = [
    {
      key: 'todayRequests',
      title: t('Requests today'),
      value: formatNumber(props.todayRequests),
      description: `${t('Total:')} ${formatNumber(props.totalRequests)}`,
      icon: Activity,
      iconTone: 'chart-1' as const,
      sparkline: props.requestsSparkline,
    },
    {
      key: 'todayUsage',
      title: t('Usage today'),
      value: props.todayUsageDisplay,
      description: `${t('Total consumed')}: ${props.totalUsedDisplay}`,
      icon: Flame,
      iconTone: 'chart-2' as const,
      sparkline: props.usageSparkline,
    },
    {
      key: 'remainQuota',
      title: t('Credit remaining'),
      value: props.remainQuotaDisplay,
      description: `${Math.round(props.usedRatio * 100)}% ${t('Used')}`,
      icon: Coins,
      iconTone: 'success' as const,
      sparkline: undefined,
    },
    {
      key: 'apiKeys',
      title: t('API Keys'),
      value: formatNumber(props.tokenTotal),
      description: `${props.tokenEnabled} ${t('Enabled')}`,
      icon: KeyRound,
      iconTone: 'info' as const,
      sparkline: undefined,
    },
  ]

  return (
    <div className='flex flex-col gap-2.5 sm:gap-3'>
      <div className='flex flex-col gap-1 px-1'>
        <h3 className='text-sm font-semibold sm:text-base'>
          {t('Usage at a glance')}
        </h3>
        <p className='text-muted-foreground text-xs sm:text-sm'>
          {t('Monitor balance, usage, and request volume')}
        </p>
      </div>
      <StaggerContainer className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {items.map((item, index) => {
          const tone = TONES[index % TONES.length] ?? 'accent-3'

          return (
            <StaggerItem
              key={item.key}
              className='from-background to-muted/25 relative overflow-hidden rounded-2xl border bg-linear-to-b px-3 py-3 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-4'
            >
              <span
                aria-hidden='true'
                className={cn(
                  'absolute inset-x-0 top-0 h-[2px] bg-linear-to-r',
                  TONE_TOP_BAR_CLASSES[tone]
                )}
              />
              <StatCard
                title={item.title}
                value={item.value}
                description={item.description}
                icon={item.icon}
                iconTone={item.iconTone}
                tone={tone}
                sparkline={item.sparkline}
                sparklineVariant='line'
                loading={props.loading}
                size='large'
              />
            </StaggerItem>
          )
        })}
      </StaggerContainer>
    </div>
  )
}
