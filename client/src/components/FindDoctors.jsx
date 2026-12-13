
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Search,
  Stethoscope,
  Star,
  CalendarDays,
  Video,
  Clock,
  MapPin,
  X,
  UserRound,
  ArrowRight,
  LoaderCircle
} from "lucide-react";

const FindDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("All");

  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [consultationType, setConsultationType] = useState("VIDEO");
  const [booking, setBooking] = useState(false);

  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  // const navigate = useNavigate();

  // Fetch doctors from backend
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoading(true);

        const token = localStorage.getItem("femmelyToken");

        const response = await axios.get(
          "http://localhost:5000/api/doctors",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setDoctors(
          response.data.doctors || response.data || []
        );

      } catch (err) {
        console.error("Error fetching doctors:", err);

        setError(
          err.response?.data?.message ||
          "Unable to fetch doctors. Please try again."
        );

      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, []);

  // Get available specializations
  const specializations = useMemo(() => {
    return [
      "All",
      ...new Set(
        doctors
          .map(doctor => doctor.specialization)
          .filter(Boolean)
      )
    ];
  }, [doctors]);

  // Search and filter doctors
  const filteredDoctors = useMemo(() => {
    return doctors.filter(doctor => {
      const doctorName =
        doctor.name || doctor.userId?.name || "";

      const matchesSearch =
        doctorName.toLowerCase().includes(search.toLowerCase()) ||
        doctor.specialization?.toLowerCase().includes(search.toLowerCase());

      const matchesSpecialization =
        specialization === "All" ||
        doctor.specialization === specialization;

      return matchesSearch && matchesSpecialization;
    });
  }, [doctors, search, specialization]);

  // Book appointment
   const handleBooking = async (e) => {
  e.preventDefault();

  if (!appointmentDate || !appointmentTime) {
    alert("Please select appointment date and time.");
    return;
  }

  try {
    setBooking(true);

    const token = localStorage.getItem("femmelyToken");

    const response = await axios.post(
      "http://localhost:5000/api/appointments",
      {
        doctorId: selectedDoctor._id,
        appointmentDate,
        timeSlot: appointmentTime,
        consultationType
      },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    alert("Appointment booked successfully!");

    // Refresh appointments immediately
    await fetchAppointments();

    setSelectedDoctor(null);
    setAppointmentDate("");
    setAppointmentTime("");
    setConsultationType("VIDEO");

  } catch (err) {
    console.error("Booking error:", err);

    alert(
      err.response?.data?.message ||
      "Unable to book appointment. Please try again."
    );

  } finally {
    setBooking(false);
  }};

  // fetech appointments
  const fetchAppointments = async () => {
  try {
    const token = localStorage.getItem("femmelyToken");

    const response = await axios.get(
      "http://localhost:5000/api/appointments/my-appointments",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    setAppointments(response.data.appointments || response.data || []);
  } 
  catch (err) {
    console.error("Error fetching appointments:", err);
  } 
  finally {
    setAppointmentsLoading(false);
  }};

  useEffect(() => {
  fetchAppointments();
  }, []);

  const today = new Date().toLocaleDateString("en-CA");

  return (

    // Main container: 10px left and right margin
    <div className="min-h-screen w-[calc(100%_-_20px)] mx-[10px] box-border bg-[#fffafa] text-[#253247] pb-8">

      {/* PAGE HEADING */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 mb-8 px-1">

        <div>
          <p className="flex items-center gap-2 text-xs font-bold tracking-widest text-pink-600 mb-2">
            <Stethoscope size={16} />
            YOUR HEALTHCARE PARTNERS
          </p>

          <h1 className="text-3xl font-bold mb-2">
            Find Your Doctor
          </h1>

          <p className="text-gray-500 text-sm">
            Connect with trusted healthcare professionals.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm border border-pink-50 w-full md:w-auto">

          <div className="bg-pink-100 text-pink-600 p-3 rounded-xl">
            <UserRound size={23} />
          </div>

          <div>
            <h3 className="text-xl font-bold">
              {doctors.length}
            </h3>

            <p className="text-xs text-gray-500">
              Available Doctors
            </p>
          </div>

        </div>
      </div>


      {/* PINK BANNER */}
      <div className="w-full bg-gradient-to-r from-pink-500 to-rose-400 rounded-2xl p-7 md:p-10 text-white mb-9 flex justify-between items-center overflow-hidden">

        <div className="max-w-2xl">

          <span className="flex items-center gap-2 text-sm font-semibold">
            <Star size={17} />
            PERSONALIZED HEALTHCARE
          </span>

          <h2 className="text-2xl md:text-3xl font-bold mt-4 mb-3">
            Your health deserves expert care.
          </h2>

          <p className="text-sm md:text-base leading-relaxed text-white/90">
            Find the right specialist, book your appointment
            and consult from the comfort of your home.
          </p>

        </div>

        <Stethoscope
          size={85}
          className="hidden md:block text-white/25 mr-8 shrink-0"
        />

      </div>


      {/* SEARCH AND FILTER SECTION */}
      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-5 mb-7 px-1">

        <div>
          <h2 className="text-xl font-bold">
            Explore Doctors
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Find the right specialist for your needs.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">

          {/* Search input */}
          <div className="flex items-center gap-3 bg-white border border-pink-100 rounded-xl px-4 py-3 w-full sm:w-80">

            <Search size={19} className="text-pink-500 shrink-0" />

            <input
              type="text"
              placeholder="Search doctor or specialization..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full min-w-0 outline-none text-sm bg-transparent"
            />

          </div>

          {/* Specialization filter */}
          <select
            value={specialization}
            onChange={e => setSpecialization(e.target.value)}
            className="bg-white border border-pink-100 rounded-xl px-4 py-3 text-sm outline-none focus:border-pink-400 w-full sm:w-auto"
          >

            {specializations.map(item => (
              <option key={item} value={item}>
                {item === "All"
                  ? "All Specializations"
                  : item}
              </option>
            ))}

          </select>

        </div>

      </div>


      {/* DOCTORS RESULT HEADING */}
      <div className="flex justify-between items-center mb-5 px-1">

        <h2 className="text-lg font-bold">
          Our Specialists
        </h2>

        <span className="text-sm text-pink-600 font-medium">
          {filteredDoctors.length} doctors found
        </span>

      </div>


      {/* LOADING STATE */}
      {loading ? (

        <div className="flex flex-col items-center justify-center py-24 text-gray-400">

          <LoaderCircle
            size={35}
            className="animate-spin text-pink-500"
          />

          <p className="mt-4 text-sm">
            Finding doctors for you...
          </p>

        </div>

      ) : error ? (

        // ERROR STATE
        <div className="text-center py-20 bg-white rounded-xl border border-pink-50">

          <p className="text-red-500">
            {error}
          </p>

        </div>

      ) : filteredDoctors.length === 0 ? (

        // EMPTY STATE
        <div className="text-center py-20 bg-white rounded-xl border border-pink-50">

          <Stethoscope
            size={40}
            className="mx-auto text-pink-300 mb-3"
          />

          <h3 className="font-bold text-lg">
            No doctors found
          </h3>

          <p className="text-gray-500 text-sm mt-2">
            Try another search or specialization.
          </p>

        </div>

      ) : (

        // DOCTORS GRID
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">

          {filteredDoctors.map(doctor => (

            <div
              key={doctor._id}
              className="min-w-0 w-full bg-white rounded-2xl border border-pink-100 shadow-sm overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
            >

              {/* DOCTOR IMAGE SECTION */}
              <div className="bg-pink-50 p-5 flex justify-between items-center gap-2">

                <div className="w-16 h-16 rounded-full bg-pink-100 flex items-center justify-center overflow-hidden text-pink-600 shrink-0">

                  {doctor.profileImage ? (

                    <img
                      src={doctor.profileImage}
                      alt={doctor.name || "Doctor"}
                      className="w-full h-full object-cover"
                    />

                  ) : (

                    <UserRound size={35} />

                  )}

                </div>

                <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-2 rounded-full whitespace-nowrap">
                  ✓ Verified Doctor
                </span>

              </div>


              {/* DOCTOR INFORMATION */}
              <div className="p-5">

                <h3 className="text-lg font-bold truncate">
                  {doctor.name || doctor.userId?.name || "Doctor"}
                </h3>

                <p className="text-pink-600 text-sm font-semibold mt-1">
                  {doctor.specialization}
                </p>

                <p className="text-gray-400 text-xs mt-2">
                  {doctor.qualification || "Qualified Medical Professional"}
                </p>


                {/* EXPERIENCE AND LOCATION */}
                <div className="space-y-3 py-5 mt-3 border-b border-gray-100">

                  <p className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock size={16} className="text-pink-500 shrink-0" />

                    {doctor.experience ?? 0} Years Experience
                  </p>

                  <p className="flex items-center gap-2 text-sm text-gray-500">
                    <MapPin size={16} className="text-pink-500 shrink-0" />

                    {doctor.city || doctor.location || "Online Consultation"}
                  </p>

                </div>


                {/* FEE AND CONSULTATION TYPE */}
                <div className="flex justify-between items-center gap-2 py-4">

                  <div>
                    <p className="text-xs text-gray-400">
                      Consultation Fee
                    </p>

                    <h3 className="text-xl font-bold mt-1">
                      ₹{doctor.consultationFee ?? "N/A"}
                    </h3>
                  </div>

                  <span className="flex items-center gap-1.5 bg-purple-50 text-purple-600 text-xs font-semibold px-3 py-2 rounded-lg whitespace-nowrap">
                    <Video size={15} />
                    Video Consult
                  </span>

                </div>


                {/* BOOK APPOINTMENT BUTTON */}
                <button
                  onClick={() => setSelectedDoctor(doctor)}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-semibold text-sm py-3 rounded-xl transition-all"
                >
                  Book Appointment

                  <ArrowRight size={17} />
                </button>

              </div>

            </div>

          ))}

        </div>

      )}


{/* MY APPOINTMENTS SECTION */}

<div className="mt-12 px-1">

  <div className="flex justify-between items-center mb-6">

    <div>
      <h2 className="text-2xl font-bold text-[#253247]">
        My Appointments
      </h2>

      <p className="text-sm text-gray-500 mt-1">
        Manage your upcoming doctor consultations.
      </p>
    </div>

    <span className="text-sm text-pink-600 font-semibold">
      {appointments.length} Appointments
    </span>

  </div>

  {appointmentsLoading ? (

    <div className="text-center py-10 text-gray-400">
      Loading your appointments...
    </div>

  ) : appointments.length === 0 ? (

    <div className="bg-white border border-pink-100 rounded-2xl
                    text-center py-12">

      <CalendarDays
        size={40}
        className="mx-auto text-pink-400 mb-3"
      />

      <h3 className="font-bold text-lg">
        No Appointments Yet
      </h3>

      <p className="text-sm text-gray-500 mt-2">
        Book an appointment with a doctor to see it here.
      </p>

    </div>

  ) : (

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

      {appointments.map((appointment) => {

        const doctor = appointment.doctorId;

        return (

          <div
            key={appointment._id}
            className="bg-white border border-pink-100
                       rounded-2xl p-5 shadow-sm"
          >

            <div className="flex justify-between items-start">

              <div>
                <h3 className="font-bold text-lg">
                  {doctor?.name || "Doctor"}
                </h3>

                <p className="text-pink-600 text-sm mt-1">
                  {doctor?.specialization || "Specialist"}
                </p>
              </div>

              <span className={`text-xs font-semibold px-3 py-2
                rounded-full ${
                  appointment.status === "confirmed"
                    ? "bg-green-100 text-green-700"
                    : appointment.status === "cancelled"
                    ? "bg-red-100 text-red-600"
                    : "bg-yellow-100 text-yellow-700"
                }`}>
                {appointment.status}
              </span>

            </div>

            <div className="space-y-3 mt-5 text-sm text-gray-500">

              <p className="flex items-center gap-2">
                <CalendarDays size={17} className="text-pink-500" />

                {new Date(
                  appointment.appointmentDate
                ).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric"
                })}
              </p>

              <p className="flex items-center gap-2">
                <Clock size={17} className="text-pink-500" />

                {appointment.timeSlot}
              </p>

              <p className="flex items-center gap-2">
                <Video size={17} className="text-pink-500" />

                {appointment.consultationType === "VIDEO"
                  ? "Video Consultation"
                  : "In-person Consultation"}
              </p>

            </div>

            {appointment.status === "confirmed" &&
             appointment.consultationType === "VIDEO" && (

              <button
                onClick={() => {
                  navigate(`/video-call/${appointment._id}`);
                }}
                className="w-full mt-5 flex items-center
                           justify-center gap-2 bg-gradient-to-r
                           from-pink-500 to-rose-400 text-white
                           font-semibold py-3 rounded-xl
                           hover:opacity-90"
              >
                <Video size={18} />
                Join Consultation
              </button>

            )}

          </div>

        );

      })}

    </div>

  )}

</div>

      {/* APPOINTMENT BOOKING MODAL */}
      {selectedDoctor && (

        <div
          onClick={() => setSelectedDoctor(null)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >

          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl"
          >

            {/* MODAL HEADER */}
            <div className="flex justify-between items-center mb-6">

              <div>
                <p className="text-xs font-bold tracking-wider text-pink-600">
                  BOOK YOUR CONSULTATION
                </p>

                <h2 className="text-xl font-bold mt-2">
                  Appointment Details
                </h2>
              </div>

              <button
                onClick={() => setSelectedDoctor(null)}
                className="bg-pink-50 text-pink-600 p-2 rounded-full"
              >
                <X size={20} />
              </button>

            </div>


            {/* SELECTED DOCTOR */}
            <div className="flex items-center gap-3 bg-pink-50 p-4 rounded-xl mb-6">

              <div className="bg-pink-100 text-pink-600 p-3 rounded-full">
                <UserRound size={25} />
              </div>

              <div>
                <h3 className="font-bold">
                  {selectedDoctor.name ||
                    selectedDoctor.userId?.name ||
                    "Doctor"}
                </h3>

                <p className="text-sm text-pink-600">
                  {selectedDoctor.specialization}
                </p>
              </div>

            </div>


            {/* BOOKING FORM */}
            <form onSubmit={handleBooking} className="space-y-4">

              {/* DATE */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Appointment Date
                </label>

                <input
                  type="date"
                  min={today}
                  required
                  value={appointmentDate}
                  onChange={e => setAppointmentDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400"
                />
              </div>


              {/* TIME */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Appointment Time
                </label>

                <input
                  type="time"
                  required
                  value={appointmentTime}
                  onChange={e => setAppointmentTime(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400"
                />
              </div>


              {/* CONSULTATION TYPE */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Consultation Type
                </label>

                <div className="grid grid-cols-2 gap-3">

                  <button
                    type="button"
                    onClick={() => setConsultationType("VIDEO")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm ${
                      consultationType === "VIDEO"
                        ? "border-pink-500 bg-pink-50 text-pink-600"
                        : "border-gray-200 text-gray-500"
                    }`}
                  >
                    <Video size={18} />
                    Video Call
                  </button>

                  <button
                    type="button"
                    onClick={() => setConsultationType("IN_PERSON")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm ${
                      consultationType === "IN_PERSON"
                        ? "border-pink-500 bg-pink-50 text-pink-600"
                        : "border-gray-200 text-gray-500"
                    }`}
                  >
                    <UserRound size={18} />
                    In Person
                  </button>

                </div>
              </div>


              {/* CONSULTATION FEE */}
              <div className="flex justify-between items-center border-t pt-4">

                <span className="text-sm text-gray-500">
                  Consultation Fee
                </span>

                <strong className="text-xl text-pink-600">
                  ₹{selectedDoctor.consultationFee ?? "N/A"}
                </strong>

              </div>


              {/* CONFIRM BUTTON */}
              <button
                type="submit"
                disabled={booking}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 to-rose-400 text-white font-semibold p-3 rounded-xl hover:opacity-90 disabled:opacity-50"
              >

                {booking
                  ? "Submitting..."
                  : "Confirm Appointment"}

                {!booking && <CalendarDays size={18} />}

              </button>

            </form>

          </div>

        </div>

      )}

    </div>
  );
};

export default FindDoctors;
