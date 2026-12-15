import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
  ArrowLeft,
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
  LoaderCircle,
  Filter,
  RotateCcw
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const normalizeMode = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap(normalizeMode);
  }

  if (value && typeof value === "object") {
    const enabledKeys = Object.entries(value)
      .filter(([, val]) => val === true)
      .map(([key]) => key);

    const stringValues = Object.values(value)
      .filter(val => typeof val === "string")
      .map(val => val.trim())
      .filter(Boolean);

    return [...new Set([...enabledKeys, ...stringValues])];
  }

  return value == null ? [] : [String(value).trim()].filter(Boolean);
};

const initialFilters = {
  city: "All",
  specialization: "All",
  gender: "All",
  mode: "All",
  language: "All",
  maxFee: ""
};

const FindDoctors = ({ onBack }) => {
  
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(initialFilters);

  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [consultationType, setConsultationType] = useState("VIDEO");
  const [booking, setBooking] = useState(false);

  // Fetch doctors from backend
  const fetchDoctors = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("femmelyToken");

      const response = await axios.get(
        `${API_URL}/doctors`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const doctorData =
        response.data.doctors || response.data || [];

      setDoctors(Array.isArray(doctorData) ? doctorData : []);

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

  useEffect(() => {
    fetchDoctors();
  }, []);

  // Update individual filters
  const handleFilterChange = (name, value) => {
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Reset all filters
  const resetFilters = () => {
    setSearch("");
    setFilters(initialFilters);
  };

  // Extract unique filter options from doctors
  const filterOptions = useMemo(() => {
    const getUniqueValues = (values) => [
      ...new Set(
        values
          .flat()
          .filter(value => value && String(value).trim())
          .map(value => String(value).trim())
      )
    ];

    return {
      cities: getUniqueValues(
        doctors.map(doctor => doctor.city || doctor.location)
      ),

      specializations: getUniqueValues(
        doctors.map(doctor => doctor.specialization)
      ),

      genders: getUniqueValues(
        doctors.map(doctor => doctor.gender)
      ),

      modes: getUniqueValues(
        doctors.flatMap(doctor =>
          normalizeMode(
            doctor.consultationMode ||
            doctor.mode ||
            doctor.consultationType
          )
        )
      ),

      languages: getUniqueValues(
        doctors.map(doctor => doctor.languages || doctor.language)
      )
    };
  }, [doctors]);

  // Filter doctors
  const filteredDoctors = useMemo(() => {
    return doctors.filter(doctor => {
      const doctorName =
        doctor.name || doctor.userId?.name || "";

      const specialization =
        doctor.specialization || "";

      const city =
        doctor.city || doctor.location || "";

      const gender =
        doctor.gender || "";

      const modes = normalizeMode(
        doctor.consultationMode ||
        doctor.mode ||
        doctor.consultationType
      );

      const languages = Array.isArray(doctor.languages)
        ? doctor.languages
        : doctor.language
          ? [doctor.language]
          : [];

      const fee = Number(
        doctor.consultationFee ?? doctor.fee ?? 0
      );

      // Search by name or specialization
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        doctorName.toLowerCase().includes(searchValue) ||
        specialization.toLowerCase().includes(searchValue);

      // City filter
      const matchesCity =
        filters.city === "All" ||
        city.toLowerCase() === filters.city.toLowerCase();

      // Specialization filter
      const matchesSpecialization =
        filters.specialization === "All" ||
        specialization === filters.specialization;

      // Gender filter
      const matchesGender =
        filters.gender === "All" ||
        gender.toLowerCase() === filters.gender.toLowerCase();

      // Consultation mode filter
      const matchesMode =
        filters.mode === "All" ||
        modes.some(
          mode => mode.toLowerCase() === filters.mode.toLowerCase()
        );

      // Language filter
      const matchesLanguage =
        filters.language === "All" ||
        languages.some(
          language =>
            String(language).toLowerCase() ===
            filters.language.toLowerCase()
        );

      // Maximum fee filter
      const matchesFee =
        filters.maxFee === "" ||
        fee <= Number(filters.maxFee);

      return (
        matchesSearch &&
        matchesCity &&
        matchesSpecialization &&
        matchesGender &&
        matchesMode &&
        matchesLanguage &&
        matchesFee
      );
    });
  }, [doctors, search, filters]);

  // Book appointment
  const handleBooking = async (e) => {
    e.preventDefault();

    if (!selectedDoctor || !appointmentDate || !appointmentTime) {
      alert("Please select appointment date and time.");
      return;
    }

    try {
      setBooking(true);

      const token = localStorage.getItem("femmelyToken");

      if (!token) {
        alert("Please login before booking an appointment.");
        return;
      }

      await axios.post(
        `${API_URL}/appointments`,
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

      // Reset booking form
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
    }
  };

  // Today's date
  const today = new Date().toLocaleDateString("en-CA");

  return (
    <div className="min-h-screen w-[calc(100%_-_20px)] mx-[10px] box-border bg-[#fffafa] text-[#253247] pb-8">

      {/* BACK TO DASHBOARD */}
      <div className="flex justify-end mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-pink-200 text-pink-600 font-semibold text-sm hover:bg-pink-50 cursor-pointer transition"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>
      </div>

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

        <div className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm border border-pink-50">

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

      {/* SEARCH SECTION */}
      <div className="mb-6 px-1">

        <div className="mb-4">
          <h2 className="text-xl font-bold">
            Explore Doctors
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Search for doctors and find the right specialist.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">

          <div className="flex items-center gap-3 bg-white border border-pink-100 rounded-xl px-4 py-3 flex-1">

            <Search size={19} className="text-pink-500 shrink-0" />

            <input
              type="text"
              placeholder="Search doctor or specialization..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full outline-none text-sm bg-transparent"
            />

          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center justify-center gap-2 border border-pink-200 text-pink-600 px-5 py-3 rounded-xl hover:bg-pink-50 text-sm font-semibold"
          >
            <RotateCcw size={16} />
            Reset Filters
          </button>

        </div>
      </div>

      {/* FILTER SECTION */}
      <div className="bg-white border border-pink-100 rounded-2xl p-5 mb-8 shadow-sm">

        <div className="flex items-center gap-2 mb-5">
          <Filter size={19} className="text-pink-500" />

          <h3 className="font-bold text-lg">
            Filter Doctors
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

          {/* CITY */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              City
            </label>

            <select
              value={filters.city}
              onChange={e => handleFilterChange("city", e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-pink-400"
            >
              <option value="All">All Cities</option>

              {filterOptions.cities.map(city => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* SPECIALIZATION */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              Specialization
            </label>

            <select
              value={filters.specialization}
              onChange={e =>
                handleFilterChange("specialization", e.target.value)
              }
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-pink-400"
            >
              <option value="All">All Specializations</option>

              {filterOptions.specializations.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* GENDER */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              Gender
            </label>

            <select
              value={filters.gender}
              onChange={e => handleFilterChange("gender", e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-pink-400"
            >
              <option value="All">All Genders</option>

              {filterOptions.genders.map(gender => (
                <option key={gender} value={gender}>
                  {gender}
                </option>
              ))}
            </select>
          </div>

          {/* CONSULTATION MODE */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              Consultation Mode
            </label>

            <select
              value={filters.mode}
              onChange={e => handleFilterChange("mode", e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-pink-400"
            >
              <option value="All">All Modes</option>

              {filterOptions.modes.map(mode => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          {/* LANGUAGE */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              Language
            </label>

            <select
              value={filters.language}
              onChange={e =>
                handleFilterChange("language", e.target.value)
              }
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-pink-400"
            >
              <option value="All">All Languages</option>

              {filterOptions.languages.map(language => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>
          </div>

          {/* MAXIMUM FEE */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              Maximum Consultation Fee (₹)
            </label>

            <input
              type="number"
              min="0"
              placeholder="Enter maximum fee"
              value={filters.maxFee}
              onChange={e =>
                handleFilterChange("maxFee", e.target.value)
              }
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-pink-400"
            />
          </div>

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

        <div className="text-center py-20 bg-white rounded-xl border border-pink-50">

          <p className="text-red-500">
            {error}
          </p>

          <button
            onClick={fetchDoctors}
            className="mt-4 px-5 py-2 bg-pink-500 text-white rounded-lg"
          >
            Try Again
          </button>

        </div>

      ) : filteredDoctors.length === 0 ? (

        <div className="text-center py-20 bg-white rounded-xl border border-pink-50">

          <Stethoscope
            size={40}
            className="mx-auto text-pink-300 mb-3"
          />

          <h3 className="font-bold text-lg">
            No doctors found
          </h3>

          <p className="text-gray-500 text-sm mt-2">
            Try changing your search or filters.
          </p>

        </div>

      ) : (

        /* DOCTORS GRID */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">

          {filteredDoctors.map(doctor => (

            <div
              key={doctor._id}
              className="min-w-0 w-full bg-white rounded-2xl border border-pink-100 shadow-sm overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
            >

              {/* DOCTOR IMAGE */}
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

                    {doctor.experience ?? doctor.experienceYears ?? 0} Years Experience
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
                      ₹{doctor.consultationFee ?? doctor.fee ?? "N/A"}
                    </h3>
                  </div>

                  <span className="flex items-center gap-1.5 bg-purple-50 text-purple-600 text-xs font-semibold px-3 py-2 rounded-lg whitespace-nowrap">
                    <Video size={15} />
                    Video Consult
                  </span>

                </div>

                {/* BOOK APPOINTMENT */}
                <button
                  type="button"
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

      {/* APPOINTMENT BOOKING MODAL */}
      {selectedDoctor && (

        <div
          onClick={() => !booking && setSelectedDoctor(null)}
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
                type="button"
                disabled={booking}
                onClick={() => setSelectedDoctor(null)}
                className="bg-pink-50 text-pink-600 p-2 rounded-full disabled:opacity-50"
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
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm ${consultationType === "VIDEO"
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
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm ${consultationType === "IN_PERSON"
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
                  ₹{selectedDoctor.consultationFee ?? selectedDoctor.fee ?? "N/A"}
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
