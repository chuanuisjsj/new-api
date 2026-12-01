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
import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  getFlowQuotaDates,
  getUserQuotaDates,
} from '@/features/dashboard/api'
import {
  TIME_GRANULARITY_OPTIONS,
  TIME_RANGE_BY_GRANULARITY,
  TIME_RANGE_PRESETS,
} from '@/features/dashboard/constants'
import {
  aggregateGroupUsage,
  safeDivide,
} from '@/features/dashboard/lib/stats'
import type { QuotaDataItem } from '@/features/dashboard/types'
import { getApiKeys } from '@/features/keys/api'
import { getDashboardPerfMetricsSummary } from '@/features/performance-metrics/api'
import { formatLatency } from '@/features/performance-metrics/lib/format'
import { getUserLogs } from '@/features/usage-logs/api'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import { formatQuota } from '@/lib/format'
import { ROLE } from '@/lib/roles'
import { requireServerSuccess } from '@/lib/server-error-message'
import { computeTimeRange, type TimeGranularity } from '@/lib/time'
import { useAuthStore } from '@/stores/auth-store'

import { ModelDistributionPanel } from './model-distribution-panel'
import { PlatformUsagePanel, type PlatformUsageRow } from './platform-usage-panel'
import { RecentUsagePanel } from './recent-usage-panel'
import { ReferenceKpiGrid } from './reference-kpi-grid'
import { ReferenceQuickActions } from './reference-quick-actions'
import { TokenTrendChart } from './token-trend-chart'

const RESOURCE_PAGE_SIZE = 100
const RECENT_LOGS_PAGE_SIZE = 5
const CUMULATIVE_DAY_COUNT = 365
const PERFORMANCE_WINDOW_HOURS = 24
const DEFAULT_DAY_COUNT = 7
const DEFAULT_GRANULARITY: TimeGranularity = 'day'

function sumQuotaItems(items: QuotaDataItem[]) {
  return items.reduce(
    (total, item) => ({
      count: total.count + (Number(item.count) || 0),
      quota: total.quota + (Number(item.quota) || 0),
      tokens: total.tokens + (Number(item.token_used) || 0),
      cache:
        total.cache +
        (Number(item.cache_read_tokens) || 0) +
        (Number(item.cache_creation_tokens) || 0),
    }),
    { count: 0, quota: 0, tokens: 0, cache: 0 }
  )
}

export function OverviewBigScreen() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.auth.user)
  const isAdmin = Boolean(user?.role && user.role >= ROLE.ADMIN)

  const [dayCount, setDayCount] = useState(DEFAULT_DAY_COUNT)
  const [granularity, setGranularity] =
    useState<TimeGranularity>(DEFAULT_GRANULARITY)

  const todayRange = useMemo(() => computeTimeRange(1), [])
  const range = useMemo(() => computeTimeRange(dayCount), [dayCount])
  const cumulativeRange = useMemo(
    () => computeTimeRange(CUMULATIVE_DAY_COUNT),
    []
  )

  const todayQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'reference-today',
      todayRange.start_timestamp,
      todayRange.end_timestamp,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({
          start_timestamp: todayRange.start_timestamp,
          end_timestamp: todayRange.end_timestamp,
          default_time: 'hour',
        })
      ),
    staleTime: 60 * 1000,
  })

  const rangeQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'reference-range',
      range.start_timestamp,
      range.end_timestamp,
      granularity,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({
          start_timestamp: range.start_timestamp,
          end_timestamp: range.end_timestamp,
          default_time: granularity,
        })
      ),
    staleTime: 60 * 1000,
  })

  const cumulativeQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'reference-cumulative',
      cumulativeRange.start_timestamp,
      cumulativeRange.end_timestamp,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({
          start_timestamp: cumulativeRange.start_timestamp,
          end_timestamp: cumulativeRange.end_timestamp,
          default_time: 'day',
        })
      ),
    staleTime: 60 * 1000,
  })

  const flowTodayQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'reference-flow-today',
      todayRange.start_timestamp,
      todayRange.end_timestamp,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getFlowQuotaDates({
          start_timestamp: todayRange.start_timestamp,
          end_timestamp: todayRange.end_timestamp,
          default_time: 'hour',
        })
      ),
    staleTime: 60 * 1000,
  })

  const flowRangeQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'reference-flow-range',
      range.start_timestamp,
      range.end_timestamp,
      granularity,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getFlowQuotaDates({
          start_timestamp: range.start_timestamp,
          end_timestamp: range.end_timestamp,
          default_time: granularity,
        })
      ),
    staleTime: 60 * 1000,
  })

  const tokensQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'reference-tokens'],
    queryFn: async () =>
      requireServerSuccess(
        await getApiKeys({ p: 1, size: RESOURCE_PAGE_SIZE })
      ),
    staleTime: 60 * 1000,
  })

  const logsQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'reference-recent-logs'],
    queryFn: async () => {
      const result = requireServerSuccess(
        await getUserLogs({ p: 1, page_size: RECENT_LOGS_PAGE_SIZE })
      )
      const items = result.success ? (result.data?.items ?? []) : []
      // /api/log/self only returns usage logs; narrow the union type.
      return items.filter(
        (item): item is UsageLog =>
          'prompt_tokens' in item && 'model_name' in item
      )
    },
    staleTime: 60 * 1000,
  })

  const perfQuery = useQuery({
    queryKey: ['dashboard-perf-metrics-summary', PERFORMANCE_WINDOW_HOURS],
    queryFn: async () =>
      requireServerSuccess(
        await getDashboardPerfMetricsSummary(PERFORMANCE_WINDOW_HOURS)
      ),
    enabled: isAdmin,
    staleTime: 60 * 1000,
    retry: false,
  })

  const todayTotals = useMemo(
    () => sumQuotaItems(todayQuery.data?.data ?? []),
    [todayQuery.data?.data]
  )
  const rangeTotals = useMemo(
    () => sumQuotaItems(rangeQuery.data?.data ?? []),
    [rangeQuery.data?.data]
  )
  const cumulativeTotals = useMemo(
    () => sumQuotaItems(cumulativeQuery.data?.data ?? []),
    [cumulativeQuery.data?.data]
  )

  const rangeMinutes = Math.max(
    (range.end_timestamp - range.start_timestamp) / 60,
    1
  )
  const rpm = safeDivide(rangeTotals.count, rangeMinutes, 2)
  const tpm = safeDivide(rangeTotals.tokens, rangeMinutes, 2)

  const platformRows: PlatformUsageRow[] = useMemo(() => {
    const rangeGroups = aggregateGroupUsage(flowRangeQuery.data?.data ?? [])
    const todayGroups = aggregateGroupUsage(flowTodayQuery.data?.data ?? [])
    const todayByGroup = new Map(
      todayGroups.map((row) => [row.group, row.quota])
    )
    return rangeGroups.map((row) => ({
      ...row,
      todayQuota: todayByGroup.get(row.group) ?? 0,
    }))
  }, [flowRangeQuery.data?.data, flowTodayQuery.data?.data])

  const tokenItems = tokensQuery.data?.data?.items ?? []
  const tokenTotal = tokensQuery.data?.data?.total ?? 0
  const tokenEnabled = tokenItems.filter((item) => item.status === 1).length

  const remainQuota = Number(user?.quota ?? 0)
  const usedQuota = Number(user?.used_quota ?? 0)
  const totalRequests = Number(user?.request_count ?? 0)

  const averageLatencyDisplay = isAdmin
    ? formatLatency(perfQuery.data?.data.summary?.avg_latency_ms ?? 0)
    : '—'

  const kpisLoading =
    todayQuery.isPending ||
    rangeQuery.isPending ||
    cumulativeQuery.isPending ||
    tokensQuery.isPending ||
    (isAdmin && perfQuery.isPending)

  const handleRangeChange = (days: number) => {
    setDayCount(days)
    if (days === 1) {
      setGranularity('hour')
    } else if (days === 29) {
      setGranularity('week')
    } else {
      setGranularity('day')
    }
  }

  const handleGranularityChange = (value: TimeGranularity) => {
    setGranularity(value)
    setDayCount(TIME_RANGE_BY_GRANULARITY[value])
  }

  const handleRefresh = () => {
    void todayQuery.refetch()
    void rangeQuery.refetch()
    void cumulativeQuery.refetch()
    void flowTodayQuery.refetch()
    void flowRangeQuery.refetch()
    void tokensQuery.refetch()
    void logsQuery.refetch()
    if (isAdmin) void perfQuery.refetch()
  }

  const isRefreshing =
    todayQuery.isFetching ||
    rangeQuery.isFetching ||
    cumulativeQuery.isFetching ||
    flowTodayQuery.isFetching ||
    flowRangeQuery.isFetching ||
    tokensQuery.isFetching ||
    logsQuery.isFetching

  return (
    <div className='flex flex-col gap-4'>
      <ReferenceKpiGrid
        balanceDisplay={formatQuota(remainQuota)}
        apiKeyTotal={tokenTotal}
        apiKeyEnabled={tokenEnabled}
        todayRequests={todayTotals.count}
        totalRequests={totalRequests}
        todayUsageDisplay={formatQuota(todayTotals.quota)}
        totalUsedDisplay={formatQuota(usedQuota)}
        todayTokens={todayTotals.tokens}
        todayCacheTokens={todayTotals.cache}
        cumulativeTokens={cumulativeTotals.tokens}
        cumulativeCacheTokens={cumulativeTotals.cache}
        rpm={rpm}
        tpm={tpm}
        averageLatencyDisplay={averageLatencyDisplay}
        loading={kpisLoading}
      />

      <PlatformUsagePanel
        rows={platformRows}
        loading={flowRangeQuery.isPending || flowTodayQuery.isPending}
      />

      <div className='flex flex-wrap items-end gap-3'>
        <div className='grid gap-1.5'>
          <Label htmlFor='overview-time-range'>{t('Time range')}</Label>
          <Select
            items={TIME_RANGE_PRESETS.map((option) => ({
              value: String(option.days),
              label: t(option.label),
            }))}
            value={String(dayCount)}
            onValueChange={(value) => handleRangeChange(Number(value))}
          >
            <SelectTrigger id='overview-time-range' className='w-32'>
              <SelectValue placeholder={t('Select default range')} />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {TIME_RANGE_PRESETS.map((option) => (
                  <SelectItem key={option.days} value={String(option.days)}>
                    {t(option.label)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className='grid gap-1.5'>
          <Label htmlFor='overview-granularity'>{t('Granularity')}</Label>
          <Select
            items={TIME_GRANULARITY_OPTIONS.map((option) => ({
              value: option.value,
              label: t(option.label),
            }))}
            value={granularity}
            onValueChange={(value) =>
              handleGranularityChange(value as TimeGranularity)
            }
          >
            <SelectTrigger id='overview-granularity' className='w-32'>
              <SelectValue placeholder={t('Select time granularity')} />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {TIME_GRANULARITY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.label)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <Button
          type='button'
          variant='outline'
          onClick={handleRefresh}
          disabled={isRefreshing}
          className='ml-auto'
        >
          <RefreshCw
            className={isRefreshing ? 'animate-spin' : undefined}
            aria-hidden='true'
          />
          {t('Refresh')}
        </Button>
      </div>

      <ModelDistributionPanel
        data={rangeQuery.data?.data ?? []}
        loading={rangeQuery.isPending}
        timeGranularity={granularity}
      />

      <TokenTrendChart
        data={rangeQuery.data?.data ?? []}
        loading={rangeQuery.isPending}
        dayCount={dayCount}
        timeGranularity={granularity}
      />

      <RecentUsagePanel
        logs={logsQuery.data ?? []}
        loading={logsQuery.isPending}
      />

      <ReferenceQuickActions />
    </div>
  )
}
