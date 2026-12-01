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
import { useMemo } from 'react'

import { getChannels } from '@/features/channels/api'
import { getUserQuotaDates } from '@/features/dashboard/api'
import {
  aggregateDailyTrend,
  getQuotaUsageRatio,
} from '@/features/dashboard/lib/overview-trend'
import { getApiKeys } from '@/features/keys/api'
import { getUserModels } from '@/lib/api'
import { formatQuota } from '@/lib/format'
import { ROLE } from '@/lib/roles'
import { requireServerSuccess } from '@/lib/server-error-message'
import { computeTimeRange } from '@/lib/time'
import { useAuthStore } from '@/stores/auth-store'

import { BigScreenKpis } from './big-screen-kpis'
import { QuotaRingPanel } from './quota-ring-panel'
import { ResourceStatusPanel } from './resource-status-panel'
import { UsageTrendChart } from './usage-trend-chart'

const TREND_DAY_COUNT = 7
const RESOURCE_PAGE_SIZE = 100

export function OverviewBigScreen() {
  const user = useAuthStore((state) => state.auth.user)
  const isAdmin = Boolean(user?.role && user.role >= ROLE.ADMIN)

  const todayRange = useMemo(() => computeTimeRange(1), [])
  const trendRange = useMemo(() => computeTimeRange(TREND_DAY_COUNT), [])

  const todayQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'big-screen-today',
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

  const trendQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'big-screen-trend',
      trendRange.start_timestamp,
      trendRange.end_timestamp,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({
          start_timestamp: trendRange.start_timestamp,
          end_timestamp: trendRange.end_timestamp,
          default_time: 'day',
        })
      ),
    staleTime: 60 * 1000,
  })

  const tokensQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'big-screen-tokens'],
    queryFn: async () =>
      requireServerSuccess(
        await getApiKeys({ p: 1, size: RESOURCE_PAGE_SIZE })
      ),
    staleTime: 60 * 1000,
  })

  const channelsQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'big-screen-channels'],
    queryFn: async () =>
      requireServerSuccess(
        await getChannels({ p: 1, page_size: RESOURCE_PAGE_SIZE })
      ),
    enabled: isAdmin,
    staleTime: 60 * 1000,
  })

  const modelsQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'user-models'],
    queryFn: async () => {
      const result = requireServerSuccess(await getUserModels())
      return result.success ? (result.data ?? []) : []
    },
    staleTime: 5 * 60 * 1000,
  })

  const remainQuota = Number(user?.quota ?? 0)
  const usedQuota = Number(user?.used_quota ?? 0)
  const totalRequests = Number(user?.request_count ?? 0)

  const todayItems = todayQuery.data?.data ?? []
  const todayRequests = todayItems.reduce(
    (total, item) => total + (Number(item.count) || 0),
    0
  )
  const todayUsage = todayItems.reduce(
    (total, item) => total + (Number(item.quota) || 0),
    0
  )

  const trendPoints = useMemo(
    () => aggregateDailyTrend(trendQuery.data?.data ?? [], TREND_DAY_COUNT),
    [trendQuery.data?.data]
  )

  const tokenItems = tokensQuery.data?.data?.items ?? []
  const tokenTotal = tokensQuery.data?.data?.total ?? 0
  const tokenEnabled = tokenItems.filter((item) => item.status === 1).length

  const channelItems = channelsQuery.data?.data?.items ?? []
  const channelTotal = channelsQuery.data?.data?.total ?? 0
  const channelEnabled = channelItems.filter((item) => item.status === 1).length

  const kpisLoading = todayQuery.isPending || tokensQuery.isPending

  return (
    <div className='flex flex-col gap-4'>
      <BigScreenKpis
        todayRequests={todayRequests}
        todayUsageDisplay={formatQuota(todayUsage)}
        totalRequests={totalRequests}
        totalUsedDisplay={formatQuota(usedQuota)}
        remainQuotaDisplay={formatQuota(remainQuota)}
        usedRatio={getQuotaUsageRatio(usedQuota, remainQuota)}
        tokenTotal={tokenTotal}
        tokenEnabled={tokenEnabled}
        requestsSparkline={trendPoints.map((point) => point.requests)}
        usageSparkline={trendPoints.map((point) => point.usage)}
        loading={kpisLoading}
      />

      <UsageTrendChart
        data={trendQuery.data?.data ?? []}
        loading={trendQuery.isPending}
      />

      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        <QuotaRingPanel usedQuota={usedQuota} remainQuota={remainQuota} />
        <ResourceStatusPanel
          isAdmin={isAdmin}
          channelTotal={channelTotal}
          channelEnabled={channelEnabled}
          tokenTotal={tokenTotal}
          tokenEnabled={tokenEnabled}
          modelCount={modelsQuery.data?.length ?? 0}
          loading={
            tokensQuery.isPending ||
            modelsQuery.isPending ||
            // A disabled channels query stays pending forever for non-admins.
            (isAdmin && channelsQuery.isPending)
          }
        />
      </div>
    </div>
  )
}
