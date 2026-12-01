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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { OverviewDashboard } from '../overview-dashboard'

// The big-screen overview renders VChart charts, whose ESM build cannot be
// loaded by vitest; stub the chart out like the performance-metrics tests.
vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))
vi.mock('@visactor/vchart', () => ({
  ThemeManager: { setCurrentTheme: vi.fn() },
}))

let client: QueryClient
let quotaItems: Array<{
  created_at: number
  count: number
  quota: number
}> = []

const now = Math.floor(Date.now() / 1000)
const todayItems = [
  { created_at: now - 3600, count: 10, quota: 5000 },
  { created_at: now - 1800, count: 5, quota: 2000 },
]
const olderItem = { created_at: now - 3 * 86400, count: 2, quota: 1000 }

beforeEach(() => {
  window.localStorage.clear()
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'dashboard-user',
    role: 1,
    quota: 1000000,
    used_quota: 250000,
    request_count: 1234,
  })
  quotaItems = [...todayItems, olderItem]
  client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  vi.spyOn(api, 'get').mockImplementation(async (url, config) => {
    switch (url) {
      case '/api/token/?p=1&size=10':
        return {
          data: {
            success: true,
            data: {
              items: [{ id: 1, name: 'App key', key: 'masked', status: 1 }],
            },
          },
        }
      case '/api/token/?p=1&size=100':
        return {
          data: {
            success: true,
            data: {
              items: [
                { id: 1, name: 'App key', key: 'masked', status: 1 },
                { id: 2, name: 'Second key', key: 'masked', status: 1 },
                { id: 3, name: 'Old key', key: 'masked', status: 2 },
              ],
              total: 3,
            },
          },
        }
      case '/api/status':
        return {
          data: {
            data: {
              api_info_enabled: false,
              announcements_enabled: false,
              faq_enabled: false,
              uptime_kuma_enabled: false,
            },
          },
        }
      case '/api/user/models':
        return {
          data: { success: true, data: ['gpt-4o-mini', 'claude-sonnet-4'] },
        }
      case '/api/data/self': {
        const granularity = (
          config as { params?: { default_time?: string } } | undefined
        )?.params?.default_time
        return {
          data: {
            success: true,
            data: granularity === 'hour' ? todayItems : quotaItems,
          },
        }
      }
      default:
        throw new Error(`Unexpected dashboard request: ${url}`)
    }
  })
})

afterEach(() => {
  cleanup()
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.localStorage.clear()
})

async function renderOverview() {
  const router = createRouter({
    routeTree: createRootRoute({ component: OverviewDashboard }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

describe('overview big screen', () => {
  it('shows big-number KPIs, trend, quota ring and resource status', async () => {
    await renderOverview()

    expect(
      await screen.findByRole('heading', { name: 'Usage at a glance' })
    ).toBeInTheDocument()
    const heading = screen.getByRole('heading', { name: 'Usage at a glance' })
    const kpiSection = heading.closest('div')?.parentElement as HTMLElement
    const kpi = within(kpiSection)
    expect(kpi.getByText('Requests today')).toBeInTheDocument()
    expect(await kpi.findByText('15')).toBeInTheDocument()
    expect(kpi.getByText('Usage today')).toBeInTheDocument()
    expect(kpi.getByText('Credit remaining')).toBeInTheDocument()
    expect(await kpi.findByText('20% Used')).toBeInTheDocument()
    expect(kpi.getByText('API Keys')).toBeInTheDocument()
    expect(screen.getByText('Usage trend')).toBeInTheDocument()
    expect(screen.getByText('Last 7 days')).toBeInTheDocument()
    expect(screen.getByText('Quota usage')).toBeInTheDocument()
    expect(screen.getByText('Resource status')).toBeInTheDocument()
    expect(
      await screen.findByRole('link', { name: /Available models/ })
    ).toBeInTheDocument()

    const kpiGrid = kpiSection.querySelector('.grid')
    expect(kpiGrid?.className).toContain('grid-cols-1')
    expect(kpiGrid?.className).toContain('sm:grid-cols-2')
    expect(kpiGrid?.className).toContain('xl:grid-cols-4')

    const statusTitle = screen.getByText('Resource status')
    const panelsGrid = statusTitle.closest('.grid')
    expect(panelsGrid?.className).toContain('grid-cols-1')
    expect(panelsGrid?.className).toContain('lg:grid-cols-2')
  })

  it('shows an empty state for the trend chart when there is no usage data', async () => {
    quotaItems = []
    await renderOverview()

    expect(await screen.findByText('No data available')).toBeInTheDocument()
    expect(screen.getByText('Requests today')).toBeInTheDocument()
  })
})
