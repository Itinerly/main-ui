import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { useLang } from '@/shared/i18n'
import { DataSources } from './DataSources'

describe('DataSources', () => {
  afterEach(() => {
    cleanup()
    useLang.setState({ lang: 'en' })
  })

  test('names each provider of a city on offer, with the wording it asks for', () => {
    render(<DataSources />)
    expect(screen.getByRole('link', { name: 'ZTP w Krakowie' })).toBeTruthy()
    expect(screen.getByText('Powered by TfL Open Data')).toBeTruthy()
    expect(screen.getAllByRole('link', { name: '© OpenStreetMap contributors' }).length).toBe(2)
  })

  test('does not list a provider whose city is not on offer', () => {
    render(<DataSources />)
    expect(screen.queryByText('TMB')).toBeNull()
  })

  test('reads in Polish', () => {
    useLang.setState({ lang: 'pl' })
    render(<DataSources />)
    expect(screen.getByText('Rozkłady jazdy transportu publicznego')).toBeTruthy()
  })
})
