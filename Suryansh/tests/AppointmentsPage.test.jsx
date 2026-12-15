
import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import AppointmentsPage from '../src/components/AppointmentsPage'
import { getDoctors } from '../src/services/doctorService'
import {
  getAppointments,
  createAppointment,
  deleteAppointment,
} from '../src/services/appointmentService'

vi.mock('../src/services/doctorService', () => ({
  getDoctors: vi.fn(),
}))

vi.mock('../src/services/appointmentService', () => ({
  getAppointments: vi.fn(),
  createAppointment: vi.fn(),
  deleteAppointment: vi.fn(),
}))

vi.mock('../src/hooks/useFetch', () => ({
  useFetch: (fetchFunction) => {
    const fetchFunctionRef = React.useRef(fetchFunction)

    const [state, setState] = React.useState({
      data: null,
      loading: true,
      error: null,
    })

    React.useEffect(() => {
      let active = true

      fetchFunctionRef.current()
        .then((data) => {
          if (active) {
            setState({ data, loading: false, error: null })
          }
        })
        .catch((error) => {
          if (active) {
            setState({ data: null, loading: false, error: error.message })
          }
        })

      return () => {
        active = false
      }
    }, [])

    return {
      ...state,
      refetch: vi.fn(),
    }
  },
}))

vi.mock('../src/components/AppointmentList', () => ({
  default: () => null,
}))

describe('AppointmentsPage API Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    getDoctors.mockResolvedValue([
      {
        id: 1,
        name: 'Dr. Test Doctor',
        rating: 4.8,
      },
    ])

    getAppointments.mockResolvedValue([])
    createAppointment.mockResolvedValue({ id: 101 })
    deleteAppointment.mockResolvedValue({})
  })

  it('fetches doctors and displays available appointment slots', async () => {
    render(<AppointmentsPage username="testuser" />)

    await waitFor(() => {
      expect(
        screen.getByText('Dr. Test Doctor · ⭐ 4.8')
      ).toBeInTheDocument()
    })

    expect(screen.getByText('9:00 AM')).toBeInTheDocument()
    expect(getDoctors).toHaveBeenCalled()
    expect(getAppointments).toHaveBeenCalled()
  })

  it('creates an appointment when a time slot is confirmed', async () => {
    render(<AppointmentsPage username="testuser" />)

    await waitFor(() => {
      expect(
        screen.getByText('Dr. Test Doctor · ⭐ 4.8')
      ).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: '9:00 AM' }))

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Confirm Slot (9:00 AM) with Dr. Test Doctor',
      })
    )

    await waitFor(() => {
      expect(createAppointment).toHaveBeenCalledWith(
        expect.objectContaining({
          doctor: 'Dr. Test Doctor',
          slot: '9:00 AM',
          patient: 'testuser',
          status: 'waiting',
        })
      )
    })

    expect(
      await screen.findByText(
        '✅ Appointment confirmed with Dr. Test Doctor!'
      )
    ).toBeInTheDocument()
  })
})
