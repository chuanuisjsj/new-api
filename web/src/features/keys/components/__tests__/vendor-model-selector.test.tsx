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
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

const { useState } = await import('react')
const { createInstance } = await import('i18next')
const { I18nextProvider, initReactI18next } = await import('react-i18next')
const { VendorModelSelector } = await import('../vendor-model-selector')

const i18n = createInstance()
await i18n.use(initReactI18next).init({
  lng: 'en',
  resources: {
    en: {
      translation: {
        Vendor: 'Vendor',
        Other: 'Other',
        'Domestic models': 'Domestic models',
        models: 'models',
        selected: 'selected',
        'Select all': 'Select all',
        Clear: 'Clear',
        'Search models': 'Search models',
        'No models available': 'No models available',
        '{{count}} models selected': '{{count}} models selected',
        'Includes {{names}}': 'Includes {{names}}',
      },
    },
  },
})

const MODELS = [
  'gpt-4o',
  'gpt-4o-mini',
  'deepseek-chat',
  'kimi-k2',
  'qwen-plus',
]

function renderSelector(props: {
  models?: string[]
  value?: string[]
  onChange?: (next: string[]) => void
  onActiveCardChange?: (models: readonly string[]) => void
}) {
  const onChange = props.onChange ?? vi.fn()
  return render(
    <I18nextProvider i18n={i18n}>
      <VendorModelSelector
        models={props.models ?? MODELS}
        value={props.value ?? []}
        onChange={onChange}
        onActiveCardChange={props.onActiveCardChange}
      />
    </I18nextProvider>
  )
}

function renderStatefulSelector() {
  function Stateful() {
    const [value, setValue] = useState<string[]>([])
    return (
      <I18nextProvider i18n={i18n}>
        <VendorModelSelector
          models={MODELS}
          value={value}
          onChange={setValue}
        />
      </I18nextProvider>
    )
  }
  return render(<Stateful />)
}

describe('VendorModelSelector', () => {
  test('shows only vendor cards that have models', () => {
    renderSelector({})

    expect(screen.getByRole('button', { name: /OpenAI/ })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Domestic models/ })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Other/ })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Anthropic/ })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Gemini/ })
    ).not.toBeInTheDocument()
  })

  test('expands a vendor card and toggles a model on click', () => {
    const onChange = vi.fn()
    renderSelector({ onChange })

    fireEvent.click(screen.getByRole('button', { name: /OpenAI/ }))
    expect(screen.getByRole('button', { name: 'gpt-4o' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'gpt-4o' }))
    expect(onChange).toHaveBeenCalledWith(['gpt-4o'])
  })

  test('toggles a selected model off and updates the selected count', () => {
    renderStatefulSelector()

    fireEvent.click(screen.getByRole('button', { name: /OpenAI/ }))
    fireEvent.click(screen.getByRole('button', { name: 'gpt-4o' }))
    expect(screen.getByText('1 models selected')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'gpt-4o' }))
    expect(screen.queryByText('1 models selected')).not.toBeInTheDocument()
  })

  test('selects and clears all models of the expanded vendor', () => {
    renderStatefulSelector()

    fireEvent.click(screen.getByRole('button', { name: /OpenAI/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(screen.getByText('2 models selected')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.queryByText('2 models selected')).not.toBeInTheDocument()
  })

  test('domestic card lists sub-vendors with their own models', () => {
    renderSelector({})

    fireEvent.click(screen.getByRole('button', { name: /Domestic models/ }))
    expect(screen.getByText('DeepSeek')).toBeInTheDocument()
    expect(screen.getByText('Kimi')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'deepseek-chat' })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'kimi-k2' })).toBeInTheDocument()
  })

  test('shows the included sub-vendors under the grid for the domestic card', () => {
    renderSelector({})

    expect(screen.queryByText(/Includes/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Domestic models/ }))
    expect(screen.getByText('Includes DeepSeek, Kimi')).toBeInTheDocument()
  })

  test('shows an empty state when no models are available', () => {
    renderSelector({ models: [] })

    expect(screen.getByText('No models available')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /OpenAI/ })
    ).not.toBeInTheDocument()
  })

  test('reports the displayed vendor card models when the card changes', () => {
    const onActiveCardChange = vi.fn()
    renderSelector({ onActiveCardChange })

    expect(onActiveCardChange).toHaveBeenLastCalledWith([
      'gpt-4o',
      'gpt-4o-mini',
    ])
    fireEvent.click(screen.getByRole('button', { name: /Domestic models/ }))
    expect(onActiveCardChange).toHaveBeenLastCalledWith([
      'deepseek-chat',
      'kimi-k2',
    ])
  })
})
