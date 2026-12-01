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

// The reference overview renders VChart charts, whose ESM build cannot be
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
  token_used: number
  cache_read_tokens: number
  cache_creation_tokens: number
  model_name: string
}> = []
let flowItems: Array<{
  created_at: number
  use_group: string
  channel_name: string
  count: number
  quota: number
  token_used: number
}> = []
let logItems: Array<{
  id: number
  created_at: number
  model_name: string
  quota: number
  prompt_tokens: number
  completion_tokens: number
}> = []

const now = Math.floor(Date.now() / 1000)
const todayItems = [
  {
    created_at: now - 3600,
    count: 10,
    quota: 5000,
    token_used: 12000,
    cache_read_tokens: 2000,
    cache_creation_tokens: 500,
    model_name: 'gpt-4o-mini',
  },
  {
    created_at: now - 1800,
    count: 5,
    quota: 2000,
    token_used: 8000,
    cache_read_tokens: 1000,
    cache_creation_tokens: 0,
    model_name: 'claude-sonnet-4',
  },
]
const olderItem = {
  created_at: now - 3 * 86400,
  count: 2,
  quota: 1000,
  token_used: 3000,
  cache_read_tokens: 0,
  cache_creation_tokens: 0,
  model_name: 'gpt-4o-mini',
}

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
  flowItems = [
    {
      created_at: now - 3600,
      use_group: 'default',
      channel_name: 'OpenAI',
      count: 12,
      quota: 6000,
      token_used: 18000,
    },
    {
      created_at: now - 3600,
      use_group: 'vip',
      channel_name: 'Anthropic',
      count: 5,
      quota: 1000,
      token_used: 2000,
    },
  ]
  logItems = [
    {
      id: 1,
      created_at: now - 600,
      model_name: 'gpt-4o-mini',
      quota: 120,
      prompt_tokens: 800,
      completion_tokens: 200,
    },
  ]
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
      case '/api/data/flow/self':
        return {
          data: {
            success: true,
            data: flowItems,
          },
        }
      default:
        if (url.startsWith('/api/log/self')) {
          return {
            data: {
              success: true,
              data: {
                items: logItems,
                total: logItems.length,
                page: 1,
                page_size: 5,
              },
            },
          }
        }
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
  it('shows the reference KPI grid, platform, model, trend, recent and quick-action sections', async () => {
    await renderOverview()

    const kpiGrid = screen
      .getByText('Tokens today')
      .closest('.grid') as HTMLElement
    const kpi = within(kpiGrid)
    for (const title of [
      'Balance',
      'API Keys',
      'Requests today',
      'Usage today',
      'Tokens today',
      'Total tokens',
      'Performance',
      'Average response',
    ]) {
      expect(kpi.getByText(title)).toBeInTheDocument()
    }
    expect(await kpi.findByText('15')).toBeInTheDocument()
    expect(kpi.getByText('2 Enabled')).toBeInTheDocument()
    expect(kpi.getByText('20K')).toBeInTheDocument()
    expect(kpi.getByText('23K')).toBeInTheDocument()
    expect(kpiGrid.className).toContain('grid-cols-2')
    expect(kpiGrid.className).toContain('lg:grid-cols-4')

    const platform = within(screen.getByLabelText('Platform discount'))
    expect(await platform.findByText('default')).toBeInTheDocument()
    expect(platform.getByText('vip')).toBeInTheDocument()
    expect(platform.getByText('Requests: 12')).toBeInTheDocument()
    expect(platform.getByText('Requests: 5')).toBeInTheDocument()

    expect(screen.getByLabelText('Time range')).toBeInTheDocument()
    expect(screen.getByLabelText('Granularity')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Refresh' })
    ).toBeInTheDocument()

    const distribution = within(screen.getByLabelText('Model distribution'))
    expect(await distribution.findByText('gpt-4o-mini')).toBeInTheDocument()
    expect(distribution.getByText('claude-sonnet-4')).toBeInTheDocument()
    expect(distribution.getByText('Actual')).toBeInTheDocument()
    expect(distribution.getByText('Standard')).toBeInTheDocument()

    expect(screen.getByLabelText('Token usage trend')).toBeInTheDocument()

    const recent = within(screen.getByLabelText('Recent usage'))
    expect(await recent.findByText('gpt-4o-mini')).toBeInTheDocument()
    expect(
      recent.getByRole('link', { name: /View all/ })
    ).toHaveAttribute('href', '/usage-logs')

    const actions = within(screen.getByLabelText('Quick actions'))
    expect(actions.getByText('Create API Key')).toBeInTheDocument()
    expect(actions.getByText('View usage logs')).toBeInTheDocument()
    expect(actions.getByText('Redemption codes')).toBeInTheDocument()
  })

  it('shows empty states for the range sections when there is no usage data', async () => {
    quotaItems = []
    flowItems = []
    logItems = []
    await renderOverview()

    expect(
      (await screen.findAllByText('No data available')).length
    ).toBeGreaterThan(0)
    expect(screen.getByText('Requests today')).toBeInTheDocument()
    expect(await screen.findByText('15')).toBeInTheDocument()
  })
})
