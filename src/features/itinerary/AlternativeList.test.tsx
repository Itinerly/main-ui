import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { RouteSort } from './AlternativeList'

afterEach(cleanup)

describe('RouteSort', () => {
  test('offers score, travel and walking, with the current one pressed', () => {
    render(<RouteSort value="travel" onChange={() => {}} />)
    const group = screen.getByRole('group', { name: 'Sort routes by' })
    const options = within(group).getAllByRole('button')
    expect(options.map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([
      ['Score', 'false'],
      ['Travel', 'true'],
      ['Walking', 'false'],
    ])
  })

  test('picking one re-sorts the list', () => {
    const onChange = mock(() => {})
    render(<RouteSort value="score" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Walking' }))
    expect(onChange).toHaveBeenCalledWith('walking')
  })
})
