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
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import type { ApiKey } from '../../types'

const { createInstance } = await import('i18next')
const { I18nextProvider, initReactI18next } = await import('react-i18next')
const { QueryClient, QueryClientProvider } =
  await import('@tanstack/react-query')
const { api } = await import('@/lib/api')
const { ApiKeysProvider } = await import('../api-keys-provider')
const { ApiKeysMutateDrawer } = await import('../api-keys-mutate-drawer')

const i18n = createInstance()
await i18n.use(initReactI18next).init({
  lng: 'en',
  resources: { en: { translation: {} } },
})

type ApiMethod = (url: string, data?: unknown) => Promise<{ data: unknown }>
type MockableApi = {
  get: ApiMethod
  post: ApiMethod
}
type RenderedDrawer = {
  queryClient: InstanceType<typeof QueryClient>
}

const apiClient = api as unknown as MockableApi
const originalGet = apiClient.get
const originalPost = apiClient.post
let renderedDrawer: RenderedDrawer | null = null

function installApiFixtures(createdPayloads: Array<Record<string, unknown>>) {
  apiClient.get = async (url, config) => {
    const groupParam = (config as { params?: { group?: string } } | undefined)
      ?.params?.group
    switch (url) {
      case '/api/status':
        return { data: { data: { default_use_auto_group: true } } }
      case '/api/user/models':
        // The per-group lookup proves each group serves at least one
        // model, so the group list stays available for these tests.
        return { data: { success: true, data: groupParam ? ['any-model'] : [] } }
      case '/api/user/self/groups':
        return {
          data: {
            success: true,
            data: {
              auto: { desc: 'Automatic routing', ratio: 'auto' },
              default: { desc: 'Standard access', ratio: 1 },
              vip: { desc: 'Priority access', ratio: 2 },
            },
          },
        }
      case '/api/token/auto-groups':
        return {
          data: {
            success: true,
            data: { groups: ['vip', 'default'], max_count: 3 },
          },
        }
      default:
        throw new Error(`Unexpected GET ${url}`)
    }
  }
  apiClient.post = async (url, data) => {
    expect(url).toBe('/api/token/')
    expect(data && typeof data === 'object').toBeTruthy()
    createdPayloads.push(data as Record<string, unknown>)
    return { data: { success: true, data: {} } }
  }
}

async function renderCreateDrawer(): Promise<void> {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const freshAt = Date.now() + 60_000
  queryClient.setQueryData(
    ['status'],
    { default_use_auto_group: true },
    { updatedAt: freshAt }
  )
  queryClient.setQueryData(
    ['user-models'],
    { success: true, data: [] },
    { updatedAt: freshAt }
  )
  queryClient.setQueryData(
    ['user-groups'],
    {
      success: true,
      data: {
        auto: { desc: 'Automatic routing', ratio: 'auto' },
        default: { desc: 'Standard access', ratio: 1 },
        vip: { desc: 'Priority access', ratio: 2 },
      },
    },
    { updatedAt: freshAt }
  )
  queryClient.setQueryData(
    ['token-auto-groups'],
    {
      success: true,
      data: { groups: ['vip', 'default'], max_count: 3 },
    },
    { updatedAt: freshAt }
  )
  renderedDrawer = { queryClient }

  render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <ApiKeysProvider>
          <ApiKeysMutateDrawer open onOpenChange={() => undefined} />
        </ApiKeysProvider>
      </I18nextProvider>
    </QueryClientProvider>
  )
  await waitFor(
    () => {
      const createButton = findButton('Create', false)
      expect(createButton).toBeEnabled()
    },
    { timeout: 1500 }
  )
}

const FILTER_MODELS = ['deepseek-chat', 'gpt-4o', 'kimi-k2']
const FILTER_GROUP_MODELS: Record<string, string[]> = {
  auto: ['deepseek-chat', 'gpt-4o', 'kimi-k2'],
  default: ['deepseek-chat'],
  vip: ['deepseek-chat', 'gpt-4o'],
}
const FILTER_GROUPS = {
  auto: { desc: 'Automatic routing', ratio: 'auto' },
  default: { desc: 'Standard access', ratio: 1 },
  vip: { desc: 'Priority access', ratio: 2 },
}

function installFilterApiFixtures() {
  apiClient.get = async (url, config) => {
    const groupParam = (config as { params?: { group?: string } } | undefined)
      ?.params?.group
    switch (url) {
      case '/api/status':
        return { data: { data: { default_use_auto_group: false } } }
      case '/api/user/models':
        return {
          data: {
            success: true,
            data: groupParam
              ? (FILTER_GROUP_MODELS[groupParam] ?? [])
              : FILTER_MODELS,
          },
        }
      case '/api/user/self/groups':
        return { data: { success: true, data: FILTER_GROUPS } }
      case '/api/token/auto-groups':
        return {
          data: {
            success: true,
            data: { groups: ['vip', 'default'], max_count: 3 },
          },
        }
      default:
        throw new Error(`Unexpected GET ${url}`)
    }
  }
  apiClient.post = async () => {
    throw new Error('Unexpected POST')
  }
}

async function renderFilterDrawer(): Promise<void> {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const freshAt = Date.now() + 60_000
  queryClient.setQueryData(
    ['status'],
    { default_use_auto_group: false },
    { updatedAt: freshAt }
  )
  queryClient.setQueryData(
    ['user-models'],
    { success: true, data: FILTER_MODELS },
    { updatedAt: freshAt }
  )
  queryClient.setQueryData(
    ['user-groups'],
    { success: true, data: FILTER_GROUPS },
    { updatedAt: freshAt }
  )
  queryClient.setQueryData(
    ['token-auto-groups'],
    {
      success: true,
      data: { groups: ['vip', 'default'], max_count: 3 },
    },
    { updatedAt: freshAt }
  )
  renderedDrawer = { queryClient }

  render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <ApiKeysProvider>
          <ApiKeysMutateDrawer open onOpenChange={() => undefined} />
        </ApiKeysProvider>
      </I18nextProvider>
    </QueryClientProvider>
  )
  await waitFor(
    () => {
      const createButton = findButton('Create', false)
      expect(createButton).toBeEnabled()
    },
    { timeout: 1500 }
  )
}

function getGroupOptionDescriptions(): string[] {
  return [
    ...document.querySelectorAll<HTMLElement>('[data-slot="command-item"]'),
  ].map((item) => item.textContent ?? '')
}

function findButton(text: string, required: true): HTMLButtonElement
function findButton(text: string, required: false): HTMLButtonElement | null
function findButton(text: string, required = true): HTMLButtonElement | null {
  const button = screen
    .queryAllByRole<HTMLButtonElement>('button')
    .find((candidate) => candidate.textContent?.includes(text))
  if (required && !button) {
    throw new Error(`Expected button containing "${text}"`)
  }
  return button ?? null
}

function getControlByLabel(
  labelText: 'Name' | 'Quantity' | 'Quota (USD)'
): HTMLInputElement
function getControlByLabel(labelText: 'Group'): HTMLButtonElement
function getControlByLabel(labelText: 'Auto group order'): HTMLElement
function getControlByLabel(labelText: string): HTMLElement {
  const label = [...document.querySelectorAll<HTMLLabelElement>('label')].find(
    (candidate) => candidate.textContent?.trim() === labelText
  )
  if (!label) {
    throw new Error(`Expected label "${labelText}"`)
  }

  const control =
    label.control ??
    label
      .closest('[data-slot="form-item"]')
      ?.querySelector<HTMLElement>(
        '[data-slot="form-control"], input, textarea, button[role="combobox"], [role="group"]'
      )
  if (!control) {
    throw new Error(`Expected control for label "${labelText}"`)
  }
  return control
}

function changeInput(input: HTMLInputElement, value: string): void {
  fireEvent.input(input, { target: { value } })
}

function selectComboboxOption(
  trigger: HTMLButtonElement,
  optionDescription: string
): void {
  fireEvent.click(trigger)
  const option = [
    ...document.querySelectorAll<HTMLElement>('[data-slot="command-item"]'),
  ].find((candidate) => candidate.textContent?.includes(optionDescription))
  if (!option) {
    throw new Error(`Expected option containing "${optionDescription}"`)
  }
  fireEvent.click(option)
}

afterEach(() => {
  apiClient.get = originalGet
  apiClient.post = originalPost
  localStorage.clear()
  if (renderedDrawer) {
    renderedDrawer.queryClient.clear()
    renderedDrawer = null
  }
})

describe('API keys mutate drawer Auto group integration', () => {
  test('inherits the root Auto order and sends an empty override for every batch-created key', async () => {
    const createdPayloads: Array<Record<string, unknown>> = []
    installApiFixtures(createdPayloads)
    await renderCreateDrawer()

    const groupTrigger = getControlByLabel('Group')
    // The group trigger only shows the current group once the per-group
    // model lookup finishes and the group is proven available.
    await waitFor(() => {
      expect(groupTrigger.textContent?.includes('auto')).toBe(true)
    })
    expect(
      document.body.textContent?.includes(
        'Using the complete global Auto order (2 groups)'
      )
    ).toBe(true)
    expect(
      [
        ...document.querySelectorAll('[data-slot="global-auto-order-name"]'),
      ].map((item) => item.textContent)
    ).toEqual(['vip', 'default'])
    expect(findButton('Restore global Auto', true).disabled).toBe(true)

    changeInput(getControlByLabel('Name'), 'batch')
    changeInput(getControlByLabel('Quantity'), '2')
    fireEvent.click(findButton('Create', true))
    await waitFor(() => expect(createdPayloads).toHaveLength(2))

    expect(createdPayloads.length).toBe(2)
    expect(createdPayloads[0]?.name).toBe('batch')
    for (const payload of createdPayloads) {
      expect(payload.group).toBe('auto')
      expect(payload.auto_groups).toEqual([])
      expect(payload.cross_group_retry).toBe(true)
    }
  })

  test('preserves an unsaved custom order and mode after Auto to ordinary to Auto changes', async () => {
    const createdPayloads: Array<Record<string, unknown>> = []
    installApiFixtures(createdPayloads)
    await renderCreateDrawer()

    const autoOrderControl = getControlByLabel('Auto group order')
    const addGroupTrigger = autoOrderControl.querySelector<HTMLButtonElement>(
      'button[role="combobox"]'
    )
    if (!addGroupTrigger) {
      throw new Error('Expected Auto group order combobox')
    }
    selectComboboxOption(addGroupTrigger, 'Priority access')

    expect(
      document.querySelector('button[aria-label="Remove vip"]')
    ).toBeTruthy()
    expect(document.body.textContent?.includes('1 / 3 groups selected')).toBe(
      true
    )
    expect(findButton('Restore global Auto', true).disabled).toBe(false)

    const groupTrigger = getControlByLabel('Group')
    selectComboboxOption(groupTrigger, 'Standard access')
    expect(document.querySelector('button[aria-label="Remove vip"]')).toBe(null)
    selectComboboxOption(groupTrigger, 'Automatic routing')

    expect(
      document.querySelector('button[aria-label="Remove vip"]')
    ).toBeTruthy()
    expect(document.body.textContent?.includes('1 / 3 groups selected')).toBe(
      true
    )
    expect(findButton('Restore global Auto', true).disabled).toBe(false)

    changeInput(getControlByLabel('Name'), 'custom')
    fireEvent.click(findButton('Create', true))
    await waitFor(() => expect(createdPayloads).toHaveLength(1))
    expect(createdPayloads[0]?.auto_groups).toEqual(['vip'])
  })
})

describe('API key expiry across editing sessions', () => {
  test.each(['close', 'save'] as const)(
    'keeps an uncached key non-expiring after %s of a key with an expiry',
    async (finish) => {
      installApiFixtures([])
      const first: ApiKey = {
        id: 1,
        name: 'expiring',
        key: '',
        status: 1,
        remain_quota: 0,
        used_quota: 0,
        unlimited_quota: true,
        expired_time: 2000000000,
        created_time: 1,
        accessed_time: 0,
        group: 'default',
        auto_groups: [],
        cross_group_retry: false,
        model_limits_enabled: false,
        model_limits: '',
        allow_ips: '',
        allow_user_quota_query: true,
      }
      const second = { ...first, id: 2, name: 'non-expiring', expired_time: -1 }
      let resolveDetail!: (value: { data: unknown }) => void
      const detail = new Promise<{ data: unknown }>((resolve) => {
        resolveDetail = resolve
      })
      const getFixture = apiClient.get
      const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
        if (url === '/api/token/1') {
          return Promise.resolve({ data: { success: true, data: first } })
        }
        if (url === '/api/token/2') return detail
        return getFixture(url)
      })
      const put = vi
        .spyOn(api, 'put')
        .mockResolvedValue({ data: { success: true } })
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      })
      renderedDrawer = { queryClient }
      const close = vi.fn()
      const tree = (currentRow: ApiKey, open: boolean) => (
        <QueryClientProvider client={queryClient}>
          <I18nextProvider i18n={i18n}>
            <ApiKeysProvider>
              <ApiKeysMutateDrawer
                open={open}
                currentRow={currentRow}
                onOpenChange={close}
              />
            </ApiKeysProvider>
          </I18nextProvider>
        </QueryClientProvider>
      )
      const view = render(tree(first, true))
      await waitFor(() =>
        expect(findButton('Save changes', true)).toBeEnabled()
      )
      await waitFor(() => expect(screen.getByLabelText('Time')).toBeEnabled())

      if (finish === 'save') {
        fireEvent.click(findButton('Save changes', true))
        await waitFor(() => expect(put).toHaveBeenCalled())
        expect(put.mock.calls[0][1]).toMatchObject({
          id: 1,
          expired_time: 2000000000,
        })
      } else {
        fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0])
      }
      await waitFor(() => expect(close.mock.calls[0]?.[0]).toBe(false))
      view.rerender(tree(first, false))
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      )
      view.rerender(tree(second, true))
      await waitFor(() => expect(get).toHaveBeenCalledWith('/api/token/2'))
      expect(findButton('Save changes', true)).toBeDisabled()
      await act(async () =>
        resolveDetail({ data: { success: true, data: second } })
      )
      await waitFor(() =>
        expect(findButton('Save changes', true)).toBeEnabled()
      )
      const expirySwitch = screen.getByRole('switch', {
        name: 'Expiration Time',
      })
      expect(expirySwitch).not.toBeChecked()
      expect(screen.queryByLabelText('Time')).toBeNull()
      fireEvent.click(findButton('Save changes', true))
      await waitFor(() =>
        expect(put).toHaveBeenLastCalledWith(
          '/api/token/',
          expect.objectContaining({ id: 2, expired_time: -1 })
        )
      )
    }
  )

  test.each(['switch', 'Clear'])(
    'submits a non-expiring key when its date is cleared with %s',
    async (action) => {
      const payloads: Array<Record<string, unknown>> = []
      installApiFixtures(payloads)
      await renderCreateDrawer()
      changeInput(getControlByLabel('Name'), 'no-expiry')
      const expirySwitch = screen.getByRole('switch', {
        name: 'Expiration Time',
      })
      expect(expirySwitch).not.toBeChecked()
      fireEvent.click(expirySwitch)
      expect(expirySwitch).toBeChecked()
      fireEvent.click(screen.getByRole('button', { name: '1 Month' }))
      expect(screen.getByLabelText('Time')).toBeEnabled()
      if (action === 'switch') {
        fireEvent.click(expirySwitch)
      } else {
        fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
      }
      expect(expirySwitch).not.toBeChecked()
      expect(screen.queryByLabelText('Time')).toBeNull()
      fireEvent.click(findButton('Create', true))
      await waitFor(() => expect(payloads).toHaveLength(1))
      expect(payloads[0]?.expired_time).toBe(-1)
    }
  )
})

describe('API keys mutate drawer user quota query switch', () => {
  test('sends false for a new key after the switch, which starts on, is turned off', async () => {
    const createdPayloads: Array<Record<string, unknown>> = []
    installApiFixtures(createdPayloads)
    await renderCreateDrawer()

    fireEvent.click(findButton('Advanced Settings', true))
    const quotaQuerySwitch = await screen.findByRole('switch', {
      name: 'Allow querying user quota',
    })
    expect(quotaQuerySwitch).toBeChecked()
    fireEvent.click(quotaQuerySwitch)
    expect(quotaQuerySwitch).not.toBeChecked()

    changeInput(getControlByLabel('Name'), 'no-user-quota')
    fireEvent.click(findButton('Create', true))
    await waitFor(() => expect(createdPayloads).toHaveLength(1))
    expect(createdPayloads[0]?.allow_user_quota_query).toBe(false)
  })
})

describe('API keys mutate drawer quota field', () => {
  test('defaults to 0 (unlimited) and sends unlimited_quota for a new key', async () => {
    const createdPayloads: Array<Record<string, unknown>> = []
    installApiFixtures(createdPayloads)
    await renderCreateDrawer()

    expect(
      document.body.textContent?.includes(
        'Set the maximum amount this API key can spend. 0 = unlimited.'
      )
    ).toBe(true)
    const quotaInput = getControlByLabel('Quota (USD)')
    expect(quotaInput).toHaveValue(0)

    changeInput(getControlByLabel('Name'), 'unlimited-key')
    fireEvent.click(findButton('Create', true))
    await waitFor(() => expect(createdPayloads).toHaveLength(1))
    expect(createdPayloads[0]?.unlimited_quota).toBe(true)
    expect(createdPayloads[0]?.remain_quota).toBe(0)
  })

  test('sends a limited quota when a positive amount is entered', async () => {
    const createdPayloads: Array<Record<string, unknown>> = []
    installApiFixtures(createdPayloads)
    await renderCreateDrawer()

    changeInput(getControlByLabel('Name'), 'limited-key')
    changeInput(getControlByLabel('Quota (USD)'), '10')
    fireEvent.click(findButton('Create', true))
    await waitFor(() => expect(createdPayloads).toHaveLength(1))
    expect(createdPayloads[0]?.unlimited_quota).toBe(false)
    expect(createdPayloads[0]?.remain_quota).toBe(5_000_000)
  })
})

describe('API keys mutate drawer group filtering by selected models', () => {
  test('only shows groups providing the selected model', async () => {
    installFilterApiFixtures()
    await renderFilterDrawer()

    // gpt-4o is only provided by auto and vip, not by default.
    fireEvent.click(screen.getByRole('button', { name: 'gpt-4o' }))

    const groupTrigger = getControlByLabel('Group')
    fireEvent.click(groupTrigger)
    await waitFor(() => {
      const descriptions = getGroupOptionDescriptions()
      expect(descriptions.length).toBeGreaterThan(0)
      expect(
        descriptions.some((text) => text.includes('Priority access'))
      ).toBe(true)
      expect(
        descriptions.some((text) => text.includes('Automatic routing'))
      ).toBe(true)
      expect(
        descriptions.some((text) => text.includes('Standard access'))
      ).toBe(false)
    })
  })

  test('counts the displayed vendor card models as selected when filtering groups', async () => {
    installFilterApiFixtures()
    await renderFilterDrawer()

    // The domestic card is on display with nothing checked yet: its
    // deepseek-chat and kimi-k2 both count, so only auto serves both.
    fireEvent.click(screen.getByRole('button', { name: /Domestic models/ }))
    fireEvent.click(screen.getByRole('button', { name: 'deepseek-chat' }))

    const groupTrigger = getControlByLabel('Group')
    fireEvent.click(groupTrigger)
    await waitFor(() => {
      const descriptions = getGroupOptionDescriptions()
      expect(descriptions.length).toBe(1)
      expect(
        descriptions.some((text) => text.includes('Automatic routing'))
      ).toBe(true)
      expect(
        descriptions.some((text) => text.includes('Priority access'))
      ).toBe(false)
      expect(
        descriptions.some((text) => text.includes('Standard access'))
      ).toBe(false)
    })
  })

  test('hides groups with no proven models when a vendor card is shown and no model is checked', async () => {
    installFilterApiFixtures()
    await renderFilterDrawer()

    // Nothing is checked; the OpenAI card is on display, so only groups
    // proven to serve its gpt-4o may be listed.
    const groupTrigger = getControlByLabel('Group')
    fireEvent.click(groupTrigger)
    await waitFor(() => {
      const descriptions = getGroupOptionDescriptions()
      expect(descriptions.length).toBe(2)
      expect(
        descriptions.some((text) => text.includes('Priority access'))
      ).toBe(true)
      expect(
        descriptions.some((text) => text.includes('Automatic routing'))
      ).toBe(true)
      expect(
        descriptions.some((text) => text.includes('Standard access'))
      ).toBe(false)
    })
  })

  test('moves the selected group to a qualifying group when the displayed card models exclude it', async () => {
    installFilterApiFixtures()
    await renderFilterDrawer()

    // While the OpenAI card is on display, vip serves its gpt-4o and
    // can be picked. Switching to the domestic card adds kimi-k2, which
    // vip does not serve, so the group must be corrected to auto.
    const groupTrigger = getControlByLabel('Group')
    fireEvent.click(groupTrigger)
    await waitFor(() => {
      expect(getGroupOptionDescriptions().length).toBeGreaterThan(0)
    })
    const vipOption = [
      ...document.querySelectorAll<HTMLElement>('[data-slot="command-item"]'),
    ].find((candidate) => candidate.textContent?.includes('Priority access'))
    if (!vipOption) {
      throw new Error('Expected option containing "Priority access"')
    }
    fireEvent.click(vipOption)
    expect(groupTrigger.textContent?.includes('Priority access')).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Domestic models/ }))
    await waitFor(() => {
      expect(groupTrigger.textContent?.includes('Automatic routing')).toBe(
        true
      )
    })
    expect(groupTrigger.textContent?.includes('Priority access')).toBe(false)
  })
})
