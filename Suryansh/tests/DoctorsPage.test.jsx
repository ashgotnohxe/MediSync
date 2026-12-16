
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import DoctorsPage from '../src/components/DoctorsPage'
import { getDoctors } from '../src/services/doctorService'

vi.mock('../src/services/doctorService', () => ({
  getDoctors: vi.fn(),
}))

vi.mock('../src/hooks/useDebounce', () => ({
  useDebounce: (value) => value,
}))

vi.mock('../src/components/DoctorCard', () => ({
  default: ({ doctor }) => <div>{doctor.name}</div>,
}))

vi.mock('../src/components/DoctorConsultModal', () => ({
  default: () => null,
}))

vi.mock('../src/components/DoctorProfileModal', () => ({
  default: () => null,
}))

describe('DoctorsPage API Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches and displays doctors from the API', async () => {
    getDoctors.mockResolvedValue([
      { id: 1, name: 'Dr. Test Doctor', specialty: 'Cardiologist' },
      { id: 2, name: 'Dr. Sample Doctor', specialty: 'Pediatrician' },
    ])

    render(<DoctorsPage username="testuser" />)

    expect(screen.getByText(/Loading doctors/i)).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Dr. Test Doctor')).toBeInTheDocument()
      expect(screen.getByText('Dr. Sample Doctor')).toBeInTheDocument()
    })

    expect(getDoctors).toHaveBeenCalled()
  })

  it('filters doctors by selected specialty', async () => {
    getDoctors.mockResolvedValue([
      { id: 1, name: 'Dr. Heart Specialist', specialty: 'Cardiologist' },
    ])

    render(<DoctorsPage username="testuser" />)

    await screen.findByText('Dr. Heart Specialist')

    fireEvent.click(screen.getByRole('button', { name: 'Cardiologist' }))

    await waitFor(() => {
      expect(getDoctors).toHaveBeenLastCalledWith(
        expect.objectContaining({ specialty: 'Cardiologist' })
      )
    })
  })

  it('shows API error and retries fetching doctors', async () => {
    getDoctors
      .mockRejectedValueOnce(new Error('Failed to load doctors'))
      .mockResolvedValueOnce([
        { id: 1, name: 'Dr. Recovered Doctor', specialty: 'Cardiologist' },
      ])

    render(<DoctorsPage username="testuser" />)

    expect(
      await screen.findByText('Failed to load doctors')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(screen.getByText('Dr. Recovered Doctor')).toBeInTheDocument()
    })

    expect(getDoctors).toHaveBeenCalledTimes(2)
  })

  it('searches doctors and resets to page 1', async () => {
    getDoctors.mockResolvedValue([
      { id: 1, name: 'Dr. Ananya Rao', specialty: 'General Physician' },
    ])

    render(<DoctorsPage username="testuser" />)

    await screen.findByText('Dr. Ananya Rao')

    fireEvent.change(
      screen.getByPlaceholderText('🔍 Search doctor or specialty...'),
      { target: { value: 'Ananya' } }
    )

    await waitFor(() => {
      expect(getDoctors).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'Ananya', _page: 1 })
      )
    })
  })

  it('sorts doctors by selected sort option', async () => {
    getDoctors.mockResolvedValue([
      { id: 1, name: 'Dr. Test Doctor', specialty: 'Cardiologist' },
    ])

    render(<DoctorsPage username="testuser" />)

    await screen.findByText('Dr. Test Doctor')

    fireEvent.change(screen.getByDisplayValue('Sort: Default'), {
      target: { value: 'priceLow' },
    })

    await waitFor(() => {
      expect(getDoctors).toHaveBeenLastCalledWith(
        expect.objectContaining({ _sort: 'price', _order: 'asc', _page: 1 })
      )
    })

    fireEvent.change(screen.getByDisplayValue('Price: Low to High'), {
      target: { value: 'rating' },
    })

    await waitFor(() => {
      expect(getDoctors).toHaveBeenLastCalledWith(
        expect.objectContaining({ _sort: 'rating', _order: 'desc', _page: 1 })
      )
    })
  })

  it('paginates with Next and Prev buttons', async () => {
    const pageOneDoctors = Array.from({ length: 6 }, (_, index) => ({
      id: index + 1,
      name: `Dr. Page One #${index + 1}`,
      specialty: 'General Physician',
    }))
    const pageTwoDoctors = [
      { id: 7, name: 'Dr. Page Two #7', specialty: 'Cardiologist' },
    ]

    getDoctors
      .mockResolvedValueOnce(pageOneDoctors)
      .mockResolvedValueOnce(pageTwoDoctors)
      .mockResolvedValueOnce(pageOneDoctors)

    render(<DoctorsPage username="testuser" />)

    await screen.findByText('Dr. Page One #1')

    const prevButton = screen.getByRole('button', { name: '← Prev' })
    const nextButton = screen.getByRole('button', { name: 'Next →' })

    expect(prevButton).toBeDisabled()
    expect(nextButton).toBeEnabled()

    fireEvent.click(nextButton)

    await screen.findByText('Dr. Page Two #7')
    expect(getDoctors).toHaveBeenLastCalledWith(
      expect.objectContaining({ _page: 2, _limit: 6 })
    )
    expect(screen.getByText('Page 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '← Prev' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Next →' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: '← Prev' }))

    await screen.findByText('Dr. Page One #1')
    expect(getDoctors).toHaveBeenLastCalledWith(
      expect.objectContaining({ _page: 1, _limit: 6 })
    )
  })

  it('displays empty state when no doctors match', async () => {
    getDoctors.mockResolvedValue([])

    render(<DoctorsPage username="testuser" />)

    expect(
      await screen.findByText('No doctors found. Try a different search.')
    ).toBeInTheDocument()
  })
})
