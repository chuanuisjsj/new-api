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
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'

import { Skeleton } from '@/components/ui/skeleton'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatQuota } from '@/lib/format'

interface RecentUsagePanelProps {
  logs: UsageLog[]
  loading?: boolean
}

export function RecentUsagePanel(props: RecentUsagePanelProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)

  let body: ReactNode
  if (props.loading) {
    body = (
      <div className='flex flex-col gap-2 p-3 sm:p-4'>
        <Skeleton className='h-12 w-full' />
        <Skeleton className='h-12 w-full' />
        <Skeleton className='h-12 w-full' />
      </div>
    )
  } else if (props.logs.length === 0) {
    body = (
      <p className='text-muted-foreground px-3 py-6 text-center text-sm sm:px-5'>
        {t('No data available')}
      </p>
    )
  } else {
    body = (
      <ul className='divide-y'>
        {props.logs.map((log) => {
          const tokens =
            (Number(log.prompt_tokens) || 0) +
            (Number(log.completion_tokens) || 0)
          return (
            <li
              key={log.id}
              className='flex items-start justify-between gap-3 px-3 py-3 sm:px-5'
            >
              <div className='flex min-w-0 flex-col gap-1'>
                <span className='truncate text-sm font-medium'>
                  {log.model_name || t('Unknown')}
                </span>
                <span className='text-muted-foreground text-xs tabular-nums'>
                  {dayjs(log.created_at * 1000).format('YYYY/MM/DD HH:mm:ss')}
                </span>
              </div>
              <div className='flex shrink-0 flex-col items-end gap-0.5 text-right'>
                <span className='text-primary font-mono text-sm font-semibold tabular-nums'>
                  {formatQuota(log.quota)}
                </span>
                <span className='text-muted-foreground text-xs tabular-nums'>
                  {formatCompactNumber(tokens, locale)} {t('Tokens')}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <section
      aria-label={t('Recent usage')}
      className='bg-card overflow-hidden rounded-2xl border shadow-xs'
    >
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <h3 className='text-sm font-semibold'>{t('Recent usage')}</h3>
        <Link
          to='/usage-logs'
          className='text-primary inline-flex items-center gap-0.5 text-xs font-medium hover:underline'
        >
          {t('View all')}
          <ChevronRight className='size-3.5' aria-hidden='true' />
        </Link>
      </div>

      {body}
    </section>
  )
}
