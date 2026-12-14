import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  RefreshCw,
  UserRound,
  Video,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/appointments";

const statusStyle = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  REJECTED: "bg-red-100 text-red-700",
};

// Patient's own appointments, with a Join Call button for confirmed video consultations
function MyAppointments({ onBack }) {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("femmelyToken");
      const response = await axios.get(`${API_URL}/my-appointments`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setAppointments(response.data.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load appointments. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "Not specified";

  return (
    <div className="min-h-screen bg-[#fff8f7] p-5 md:p-10">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-pink-600 font-semibold mb-6"
      >
        <ArrowLeft size={20} />
        Back to Dashboard
      </button>

      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">My Appointments</h1>
            <p className="text-gray-500 mt-2">
              Join your video consultation once the doctor confirms it.
            </p>
          </div>

          <button
            onClick={fetchAppointments}
            className="flex items-center gap-2 rounded-xl border border-pink-100 bg-white px-4 py-3 text-sm font-semibold text-pink-600 hover:bg-pink-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {loading && <p className="text-gray-500">Loading appointments...</p>}

        {error && (
          <p className="text-red-500 bg-red-50 p-4 rounded-xl">{error}</p>
        )}

        {!loading && !error && appointments.length === 0 && (
          <div className="bg-white p-8 rounded-2xl text-center border border-pink-100">
            <CalendarDays size={40} className="mx-auto text-pink-400 mb-3" />
            <h3 className="font-bold text-gray-700">No appointments yet</h3>
          </div>
        )}

        <div className="space-y-4">
          {appointments.map((appointment) => {
            const doctor = appointment.doctorId || {};
            const status = appointment.status || "PENDING";

            return (
              <div
                key={appointment._id}
                className="bg-white p-5 rounded-2xl border border-pink-100 shadow-sm flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 shrink-0 rounded-full bg-pink-100 flex items-center justify-center text-pink-600">
                    <UserRound size={27} />
                  </div>

                  <div>
                    <h3 className="font-bold text-lg text-gray-800">
                      {doctor.name || "Doctor"}
                    </h3>
                    <p className="text-pink-600 text-sm">
                      {doctor.specialization}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={15} />
                        {formatDate(appointment.appointmentDate)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={15} />
                        {appointment.timeSlot || "Not specified"}
                      </span>
                      <span className="rounded-lg bg-pink-50 px-3 py-1 text-xs font-medium text-pink-600">
                        {appointment.consultationType}
                      </span>
                      <span
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                          statusStyle[status] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  </div>
                </div>

                {status === "CONFIRMED" &&
                  appointment.consultationType === "VIDEO" && (
                    <button
                      onClick={() => navigate(`/video-call/${appointment._id}`)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-pink-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600"
                    >
                      <Video size={17} />
                      Join Call
                    </button>
                  )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default MyAppointments;
