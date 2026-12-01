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
  Asterisk,
  Boxes,
  Check,
  Fish,
  Gem,
  Hexagon,
  Layers,
  Moon,
  Search,
  Sparkles,
  Waves,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toIntlLocale } from '@/i18n/languages'
import { cn } from '@/lib/utils'

import {
  groupModelsByVendor,
  MODEL_VENDOR_LABELS,
  type DomesticVendorId,
  type VendorCardGroup,
  type VendorCardId,
} from '../lib/vendor-models'

interface VendorModelSelectorProps {
  /** All models the key may use. */
  models: string[]
  /** Currently limited models. Empty means "allow all". */
  value: string[]
  onChange: (next: string[]) => void
  /** Reports the models of the vendor card on display, so the group picker can follow them. */
  onActiveCardChange?: (models: readonly string[]) => void
}

const VENDOR_CARD_META: Record<
  VendorCardId,
  { icon: LucideIcon; tileClass: string }
> = {
  openai: {
    icon: Sparkles,
    tileClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
  anthropic: {
    icon: Asterisk,
    tileClass: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  },
  gemini: {
    icon: Gem,
    tileClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  domestic: {
    icon: Layers,
    tileClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  other: {
    icon: Boxes,
    tileClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
  },
}

const SUB_VENDOR_META: Record<
  DomesticVendorId,
  { icon: LucideIcon; tileClass: string }
> = {
  deepseek: {
    icon: Fish,
    tileClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
  },
  kimi: {
    icon: Moon,
    tileClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  glm: {
    icon: Hexagon,
    tileClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
  minimax: {
    icon: Waves,
    tileClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
}

function ModelChipList(props: {
  models: string[]
  selected: string[]
  onToggle: (model: string) => void
}) {
  if (props.models.length === 0) return null
  return (
    <div className='flex flex-wrap gap-1.5'>
      {props.models.map((model) => {
        const isSelected = props.selected.includes(model)
        return (
          <button
            key={model}
            type='button'
            aria-pressed={isSelected}
            onClick={() => props.onToggle(model)}
            className={cn(
              'inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-xs transition-colors',
              isSelected
                ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                : 'border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground'
            )}
          >
            {isSelected && (
              <Check className='size-3 shrink-0' aria-hidden='true' />
            )}
            <span className='truncate'>{model}</span>
          </button>
        )
      })}
    </div>
  )
}

export function VendorModelSelector(props: VendorModelSelectorProps) {
  const { t, i18n } = useTranslation()
  const [expandedCard, setExpandedCard] = useState<VendorCardId | null>(null)
  const [query, setQuery] = useState('')

  const groups = useMemo(
    () => groupModelsByVendor(props.models),
    [props.models]
  )
  const activeCard =
    groups.find((group) => group.id === expandedCard) ?? groups[0] ?? null
  const activeCardId = activeCard?.id ?? null

  // Report the displayed card's models upstream. Guard on the joined
  // names: the card object is rebuilt whenever the models array gets a
  // new identity, and reporting on every rebuild would re-render the
  // parent in a loop.
  const onActiveCardChange = props.onActiveCardChange
  const lastReportedModels = useRef<string | null>(null)
  useEffect(() => {
    const models = activeCard?.models ?? []
    const key = models.join(',')
    if (lastReportedModels.current === key) return
    lastReportedModels.current = key
    onActiveCardChange?.(models)
  }, [activeCard, onActiveCardChange])
  // The reference station lists a domestic card's sub-vendors under the
  // grid ("Includes DeepSeek, Kimi, GLM, MiniMax").
  const activeSubVendorNames = useMemo(() => {
    if (!activeCard?.subVendors) return null
    const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
    const names = activeCard.subVendors.map(
      (sub) => MODEL_VENDOR_LABELS[sub.id]
    )
    return new Intl.ListFormat(locale, {
      style: 'narrow',
      type: 'conjunction',
    }).format(names)
  }, [activeCard, i18n.language, i18n.resolvedLanguage])

  const getCardLabel = (group: VendorCardGroup): string => {
    if (group.id === 'domestic') return t('Domestic models')
    if (group.id === 'other') return t('Other')
    return MODEL_VENDOR_LABELS[group.id]
  }

  const countSelected = (models: string[]): number =>
    models.filter((model) => props.value.includes(model)).length

  const toggleModel = (model: string) => {
    props.onChange(
      props.value.includes(model)
        ? props.value.filter((item) => item !== model)
        : [...props.value, model]
    )
  }

  const setModelsSelected = (models: string[], selected: boolean) => {
    if (selected) {
      props.onChange([
        ...props.value,
        ...models.filter((model) => !props.value.includes(model)),
      ])
    } else {
      props.onChange(props.value.filter((model) => !models.includes(model)))
    }
  }

  const handleCardClick = (group: VendorCardGroup) => {
    setQuery('')
    setExpandedCard((current) => (current === group.id ? null : group.id))
  }

  const normalizedQuery = query.trim().toLowerCase()
  const filterModels = (models: string[]): string[] =>
    normalizedQuery
      ? models.filter((model) => model.toLowerCase().includes(normalizedQuery))
      : models

  if (groups.length === 0) {
    return (
      <p className='text-muted-foreground text-sm'>
        {t('No models available')}
      </p>
    )
  }

  const activeModels = activeCard ? filterModels(activeCard.models) : []

  return (
    <div className='flex flex-col gap-3'>
      <div
        className='grid grid-cols-2 gap-2.5 sm:grid-cols-3'
        role='group'
        aria-label={t('Vendor')}
      >
        {groups.map((group) => {
          const meta = VENDOR_CARD_META[group.id]
          const Icon = meta.icon
          const selectedCount = countSelected(group.models)
          const isExpanded = activeCardId === group.id
          return (
            <button
              key={group.id}
              type='button'
              aria-expanded={isExpanded}
              onClick={() => handleCardClick(group)}
              className={cn(
                'relative flex flex-col gap-2 rounded-xl border p-3 text-left transition-all',
                isExpanded
                  ? 'border-primary/60 bg-primary/5 shadow-sm ring-1 ring-primary/40'
                  : 'border-border bg-background hover:border-primary/40 hover:shadow-sm'
              )}
            >
              {selectedCount > 0 && (
                <span className='bg-primary text-primary-foreground absolute top-2 right-2 flex size-5 items-center justify-center rounded-full shadow-xs'>
                  <Check className='size-3' aria-hidden='true' />
                </span>
              )}
              {group.subVendors ? (
                <span className='flex items-center gap-1' aria-hidden='true'>
                  {group.subVendors.map((sub) => {
                    const subMeta = SUB_VENDOR_META[sub.id]
                    const SubIcon = subMeta.icon
                    return (
                      <span
                        key={sub.id}
                        className={cn(
                          'flex size-9 items-center justify-center rounded-lg',
                          subMeta.tileClass
                        )}
                      >
                        <SubIcon className='size-4' />
                      </span>
                    )
                  })}
                </span>
              ) : (
                <span
                  className={cn(
                    'flex size-9 items-center justify-center rounded-lg',
                    meta.tileClass
                  )}
                >
                  <Icon className='size-4.5' aria-hidden='true' />
                </span>
              )}
              <span className='flex flex-col gap-0.5'>
                <span className='truncate text-sm font-semibold'>
                  {getCardLabel(group)}
                </span>
                <span className='text-muted-foreground text-xs tabular-nums'>
                  {group.models.length} {t('models')} · {selectedCount}{' '}
                  {t('selected')}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {activeSubVendorNames && (
        <p className='text-muted-foreground text-xs'>
          {t('Includes {{names}}', { names: activeSubVendorNames })}
        </p>
      )}

      {activeCard && (
        <div className='bg-muted/30 flex flex-col gap-3 rounded-xl border p-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <span className='text-sm font-semibold'>
              {getCardLabel(activeCard)}
            </span>
            <span className='flex items-center gap-1'>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-7 px-2 text-xs'
                onClick={() => setModelsSelected(activeCard.models, true)}
              >
                {t('Select all')}
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-7 px-2 text-xs'
                onClick={() => setModelsSelected(activeCard.models, false)}
              >
                {t('Clear')}
              </Button>
            </span>
          </div>

          {activeCard.models.length > 6 && (
            <div className='relative'>
              <Search
                className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2'
                aria-hidden='true'
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Search models')}
                aria-label={t('Search models')}
                className='bg-background h-8 pl-8 text-xs'
              />
            </div>
          )}

          {activeCard.subVendors ? (
            <div className='flex flex-col gap-3'>
              {activeCard.subVendors.map((sub) => {
                const subMeta = SUB_VENDOR_META[sub.id]
                const SubIcon = subMeta.icon
                const visible = filterModels(sub.models)
                if (visible.length === 0 && normalizedQuery) return null
                return (
                  <div key={sub.id} className='flex flex-col gap-2'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <span className='flex items-center gap-1.5 text-xs font-medium'>
                        <span
                          className={cn(
                            'flex size-5 items-center justify-center rounded-md',
                            subMeta.tileClass
                          )}
                        >
                          <SubIcon className='size-3' aria-hidden='true' />
                        </span>
                        {MODEL_VENDOR_LABELS[sub.id]}
                        <span className='text-muted-foreground tabular-nums'>
                          {countSelected(sub.models)}/{sub.models.length}
                        </span>
                      </span>
                      <span className='flex items-center gap-1'>
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          className='h-6 px-1.5 text-[11px]'
                          onClick={() => setModelsSelected(sub.models, true)}
                        >
                          {t('Select all')}
                        </Button>
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          className='h-6 px-1.5 text-[11px]'
                          onClick={() => setModelsSelected(sub.models, false)}
                        >
                          {t('Clear')}
                        </Button>
                      </span>
                    </div>
                    <ModelChipList
                      models={visible}
                      selected={props.value}
                      onToggle={toggleModel}
                    />
                  </div>
                )
              })}
            </div>
          ) : (
            <ModelChipList
              models={activeModels}
              selected={props.value}
              onToggle={toggleModel}
            />
          )}

          {activeModels.length === 0 && (
            <p className='text-muted-foreground py-1 text-xs'>
              {t('No models available')}
            </p>
          )}
        </div>
      )}

      {props.value.length > 0 && (
        <div className='flex items-center justify-between gap-2'>
          <span className='text-muted-foreground text-xs tabular-nums'>
            {t('{{count}} models selected', { count: props.value.length })}
          </span>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='h-7 gap-1 px-2 text-xs'
            onClick={() => props.onChange([])}
          >
            <X className='size-3.5' aria-hidden='true' />
            {t('Clear all')}
          </Button>
        </div>
      )}
    </div>
  )
}
