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
import { Gift, KeyRound, ScrollText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'

const QUICK_ACTIONS = [
  {
    key: 'create-key',
    to: '/keys',
    icon: KeyRound,
    titleKey: 'Create API Key',
    descriptionKey: 'Create a key for your app or service',
  },
  {
    key: 'usage-logs',
    to: '/usage-logs',
    icon: ScrollText,
    titleKey: 'View usage logs',
    descriptionKey: 'Inspect requests, errors, and billing details',
  },
  {
    key: 'redemption-codes',
    to: '/redemption-codes',
    icon: Gift,
    titleKey: 'Redemption codes',
    descriptionKey: 'Use a redemption code for credits',
  },
] as const

export function ReferenceQuickActions() {
  const { t } = useTranslation()

  return (
    <section
      aria-label={t('Quick actions')}
      className='bg-card overflow-hidden rounded-2xl border shadow-xs'
    >
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5 sm:py-3'>
        <h3 className='text-sm font-semibold'>{t('Quick actions')}</h3>
      </div>
      <div className='grid gap-2 p-3 sm:grid-cols-3 sm:p-4'>
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.key}
              to={action.to}
              className='hover:bg-muted/60 flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors sm:flex-col sm:items-start sm:gap-2 sm:px-4 sm:py-4'
            >
              <span className='bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg'>
                <Icon className='size-4.5' aria-hidden='true' />
              </span>
              <span className='flex min-w-0 flex-col gap-0.5'>
                <span className='text-sm font-medium'>{t(action.titleKey)}</span>
                <span className='text-muted-foreground text-xs'>
                  {t(action.descriptionKey)}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
