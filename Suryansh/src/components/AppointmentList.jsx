// Displays the patient's scheduled appointments with a Cancel action
export default function AppointmentList({ appointments, onCancel }) {
  return (
    <>
      <h3 className="appt-section-title">Your Scheduled Appointments</h3>

      {appointments.length === 0 ? (
        <p className="appt-empty">No appointments booked yet.</p>
      ) : (
        <div className="appt-list">
          {appointments.map((appointment, index) => (
            <div key={appointment.id || index} className="appt-row">
              <div className="appt-row-info">
                <span className="appt-row-doc">🩺 {appointment.doctor}</span>
                <span className="appt-row-slot">
                  ⏰ {appointment.slot || appointment.time}
                </span>
              </div>

              <button
                type="button"
                className="appt-cancel-btn-sm"
                onClick={() => onCancel(appointment.doctor)}
              >
                Cancel
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
