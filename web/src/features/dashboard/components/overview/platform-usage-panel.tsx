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
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import type { GroupUsageRow } from '@/features/dashboard/lib/stats'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'

export interface PlatformUsageRow extends GroupUsageRow {
  /** Charged quota used today by this group. */
  todayQuota: number
}

interface PlatformUsagePanelProps {
  rows: PlatformUsageRow[]
  loading?: boolean
}

export function PlatformUsagePanel(props: PlatformUsagePanelProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)

  let body: ReactNode
  if (props.loading) {
    body = (
      <div className='flex flex-col gap-2 p-3 sm:p-4'>
        <Skeleton className='h-12 w-full' />
        <Skeleton className='h-12 w-full' />
      </div>
    )
  } else if (props.rows.length === 0) {
    body = (
      <p className='text-muted-foreground px-3 py-6 text-center text-sm sm:px-5'>
        {t('No data available')}
      </p>
    )
  } else {
    body = (
      <ul className='divide-y'>
        {props.rows.map((row) => (
          <li
            key={row.group}
            className='flex items-start justify-between gap-3 px-3 py-3 sm:px-5'
          >
            <div className='flex min-w-0 flex-col gap-1'>
              <span className='truncate text-sm font-medium'>
                {row.group}
              </span>
              <span className='text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5 text-xs tabular-nums'>
                <span>
                  {t("Today's usage")}: {formatQuota(row.todayQuota)}
                </span>
                <span>
                  {t('Requests')}: {formatNumber(row.count, locale)}
                </span>
                <span>
                  {t('Tokens')}: {formatCompactNumber(row.tokens, locale)}
                </span>
              </span>
            </div>
            <span className='text-primary shrink-0 font-mono text-sm font-semibold tabular-nums'>
              {formatQuota(row.quota)}
            </span>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <section
      aria-label={t('Platform discount')}
      className='bg-card overflow-hidden rounded-2xl border shadow-xs'
    >
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <h3 className='text-sm font-semibold'>{t('Platform discount')}</h3>
        <span className='text-muted-foreground text-xs tabular-nums'>
          {t('{{count}} platforms', { count: props.rows.length })}
        </span>
      </div>

      {body}
    </section>
  )
}
