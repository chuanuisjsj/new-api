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
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'

import { ReferenceKpiGrid } from '../reference-kpi-grid'

const KPI_PROPS = {
  balanceDisplay: '$100.00',
  apiKeyTotal: 3,
  apiKeyEnabled: 2,
  todayRequests: 15,
  totalRequests: 100,
  todayUsageDisplay: '$1.20',
  totalUsedDisplay: '$10.00',
  todayTokens: 20000,
  todayCacheTokens: 5000,
  cumulativeTokens: 23000,
  cumulativeCacheTokens: 6000,
  rpm: 10,
  tpm: 5000,
  averageLatencyDisplay: '120ms',
  loading: false,
}

async function renderKpiGrid() {
  const root = createRootRoute({ component: Outlet })
  const routes = [
    createRoute({
      getParentRoute: () => root,
      path: '/',
      component: () => <ReferenceKpiGrid {...KPI_PROPS} />,
    }),
    createRoute({
      getParentRoute: () => root,
      path: '/keys',
      component: () => <div>Keys page</div>,
    }),
    createRoute({
      getParentRoute: () => root,
      path: '/wallet',
      component: () => <div>Wallet page</div>,
    }),
    createRoute({
      getParentRoute: () => root,
      path: '/usage-logs',
      component: () => <div>Usage logs page</div>,
    }),
  ]
  const router = createRouter({
    routeTree: root.addChildren(routes),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  const view = render(<RouterProvider router={router} />)
  return { router, ...view }
}

afterEach(() => {
  cleanup()
})

describe('reference KPI grid', () => {
  it('navigates to /keys when the API Keys card is clicked', async () => {
    const user = userEvent.setup()
    const { router } = await renderKpiGrid()

    const apiKeysLink = screen.getByRole('link', { name: /API Keys/ })
    expect(apiKeysLink).toHaveAttribute('href', '/keys')
    await user.click(apiKeysLink)

    await waitFor(() => expect(router.state.location.pathname).toBe('/keys'))
    expect(await screen.findByText('Keys page')).toBeInTheDocument()
  })

  it('navigates to /wallet when the Balance card is clicked', async () => {
    const user = userEvent.setup()
    const { router } = await renderKpiGrid()

    const balanceLink = screen.getByRole('link', { name: /Balance/ })
    expect(balanceLink).toHaveAttribute('href', '/wallet')
    await user.click(balanceLink)

    await waitFor(() => expect(router.state.location.pathname).toBe('/wallet'))
    expect(await screen.findByText('Wallet page')).toBeInTheDocument()
  })

  it('navigates to /usage-logs when a usage card is clicked', async () => {
    const user = userEvent.setup()
    for (const title of [
      'Requests today',
      'Usage today',
      'Tokens today',
      'Total tokens',
    ]) {
      const { router, unmount } = await renderKpiGrid()

      const usageLink = screen.getByRole('link', { name: new RegExp(title) })
      expect(usageLink).toHaveAttribute('href', '/usage-logs')
      await user.click(usageLink)

      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/usage-logs')
      )
      expect(await screen.findByText('Usage logs page')).toBeInTheDocument()
      unmount()
    }
  })

  it('does not render the performance cards as links', async () => {
    await renderKpiGrid()

    expect(screen.getAllByRole('link')).toHaveLength(6)
    for (const title of ['Performance', 'Average response']) {
      expect(screen.getByText(title).closest('a')).toBeNull()
    }
  })
})
