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
import { Link } from '@tanstack/react-router'
import {
  ChevronRight,
  KeyRound,
  Layers,
  LayoutGrid,
  RadioTower,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { IconBadge, type IconBadgeTone } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/format'

interface ResourceRow {
  key: string
  label: string
  value: number
  sub?: string
  to: '/channels' | '/keys' | '/pricing'
  icon: LucideIcon
  tone: IconBadgeTone
}

interface ResourceStatusPanelProps {
  isAdmin: boolean
  channelTotal: number
  channelEnabled: number
  tokenTotal: number
  tokenEnabled: number
  modelCount: number
  loading?: boolean
}

export function ResourceStatusPanel(props: ResourceStatusPanelProps) {
  const { t } = useTranslation()

  const rows: ResourceRow[] = []
  if (props.isAdmin) {
    rows.push({
      key: 'channels',
      label: t('Channels'),
      value: props.channelTotal,
      sub: `${props.channelEnabled} ${t('Enabled')}`,
      to: '/channels',
      icon: RadioTower,
      tone: 'info',
    })
  }
  rows.push({
    key: 'tokens',
    label: t('API Keys'),
    value: props.tokenTotal,
    sub: `${props.tokenEnabled} ${t('Enabled')}`,
    to: '/keys',
    icon: KeyRound,
    tone: 'success',
  })
  rows.push({
    key: 'models',
    label: t('Available models'),
    value: props.modelCount,
    to: '/pricing',
    icon: Layers,
    tone: 'chart-4',
  })

  return (
    <div className='bg-card flex flex-col overflow-hidden rounded-2xl border shadow-xs'>
      <div className='flex items-center gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <IconBadge tone='chart-4' size='sm'>
          <LayoutGrid />
        </IconBadge>
        <div className='text-sm font-semibold'>{t('Resource status')}</div>
      </div>

      <div className='flex flex-1 flex-col justify-center gap-2 p-3 sm:p-4'>
        {props.loading
          ? rows.map((row) => (
              <Skeleton key={row.key} className='h-[60px] rounded-xl' />
            ))
          : rows.map((row) => {
              const Icon = row.icon

              return (
                <Link
                  key={row.key}
                  to={row.to}
                  className='hover:bg-muted/50 focus-visible:ring-ring flex items-center justify-between gap-3 rounded-xl border px-3 py-3 transition-colors outline-none focus-visible:ring-2'
                >
                  <span className='flex min-w-0 items-center gap-3'>
                    <IconBadge tone={row.tone}>
                      <Icon />
                    </IconBadge>
                    <span className='flex min-w-0 flex-col gap-0.5'>
                      <span className='truncate text-sm font-medium'>
                        {row.label}
                      </span>
                      {row.sub && (
                        <span className='text-muted-foreground truncate text-xs'>
                          {row.sub}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className='flex shrink-0 items-center gap-1'>
                    <span className='text-xl font-semibold tabular-nums sm:text-2xl'>
                      {formatNumber(row.value)}
                    </span>
                    <ChevronRight
                      className='text-muted-foreground size-4'
                      aria-hidden='true'
                    />
                  </span>
                </Link>
              )
            })}
      </div>
    </div>
  )
}
