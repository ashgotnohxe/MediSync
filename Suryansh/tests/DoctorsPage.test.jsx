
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
})
