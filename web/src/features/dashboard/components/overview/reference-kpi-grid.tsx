import { Link } from '@tanstack/react-router'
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
import {
  Activity,
  Coins,
  Database,
  KeyRound,
  Timer,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { StaggerContainer, StaggerItem } from '@/components/page-transition'
import type { IconBadgeTone } from '@/components/ui/icon-badge'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber } from '@/lib/format'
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

const KPI_CARD_CLASS_NAME =
  'from-background to-muted/25 relative overflow-hidden rounded-2xl border bg-linear-to-b px-3 py-3 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-4'

interface ReferenceKpiGridProps {
  balanceDisplay: string
  apiKeyTotal: number
  apiKeyEnabled: number
  todayRequests: number
  totalRequests: number
  todayUsageDisplay: string
  totalUsedDisplay: string
  todayTokens: number
  todayCacheTokens: number
  cumulativeTokens: number
  cumulativeCacheTokens: number
  rpm: number
  tpm: number
  averageLatencyDisplay: string
  loading: boolean
}

interface KpiItem {
  key: string
  title: string
  value: string
  description: string
  icon: LucideIcon
  iconTone: IconBadgeTone
  to?: '/keys' | '/wallet' | '/usage-logs'
}

export function ReferenceKpiGrid(props: ReferenceKpiGridProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)

  const items: KpiItem[] = [
    {
      key: 'balance',
      title: t('Balance'),
      value: props.balanceDisplay,
      description: t('Available'),
      icon: Wallet,
      iconTone: 'success',
      to: '/wallet',
    },
    {
      key: 'apiKeys',
      title: t('API Keys'),
      value: formatNumber(props.apiKeyTotal, locale),
      description: `${props.apiKeyEnabled} ${t('Enabled')}`,
      icon: KeyRound,
      iconTone: 'info',
      to: '/keys',
    },
    {
      key: 'todayRequests',
      title: t('Requests today'),
      value: formatNumber(props.todayRequests, locale),
      description: `${t('Total:')} ${formatNumber(props.totalRequests, locale)}`,
      icon: Activity,
      iconTone: 'chart-1',
      to: '/usage-logs',
    },
    {
      key: 'todayUsage',
      title: t('Usage today'),
      value: props.todayUsageDisplay,
      description: `${t('Total consumed')}: ${props.totalUsedDisplay}`,
      icon: Coins,
      iconTone: 'chart-2',
      to: '/usage-logs',
    },
    {
      key: 'todayTokens',
      title: t('Tokens today'),
      value: formatCompactNumber(props.todayTokens, locale),
      description: t('Cache: {{value}}', {
        value: formatCompactNumber(props.todayCacheTokens, locale),
      }),
      icon: Database,
      iconTone: 'chart-3',
      to: '/usage-logs',
    },
    {
      key: 'cumulativeTokens',
      title: t('Total tokens'),
      value: formatCompactNumber(props.cumulativeTokens, locale),
      description: t('Cache: {{value}}', {
        value: formatCompactNumber(props.cumulativeCacheTokens, locale),
      }),
      icon: Database,
      iconTone: 'chart-4',
      to: '/usage-logs',
    },
    {
      key: 'performance',
      title: t('Performance'),
      value: `${formatNumber(props.rpm, locale)} RPM`,
      description: `${formatNumber(props.tpm, locale)} TPM`,
      icon: Zap,
      iconTone: 'warning',
    },
    {
      key: 'averageLatency',
      title: t('Average response'),
      value: props.averageLatencyDisplay,
      description: t('Average time'),
      icon: Timer,
      iconTone: 'success',
    },
  ]

  return (
    <StaggerContainer className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
      {items.map((item, index) => {
        const tone = TONES[index % TONES.length] ?? 'accent-3'
        const content = (
          <>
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
              loading={props.loading}
              size='large'
            />
          </>
        )

        if (item.to) {
          return (
            <StaggerItem key={item.key}>
              <Link
                to={item.to}
                className={cn(
                  KPI_CARD_CLASS_NAME,
                  'block h-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring'
                )}
              >
                {content}
              </Link>
            </StaggerItem>
          )
        }

        return (
          <StaggerItem key={item.key} className={KPI_CARD_CLASS_NAME}>
            {content}
          </StaggerItem>
        )
      })}
    </StaggerContainer>
  )
}
