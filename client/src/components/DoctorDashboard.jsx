
// import React, { useEffect, useMemo, useState } from "react";
// import axios from "axios";
// import { useNavigate } from "react-router-dom";
// import {
//   Stethoscope,
//   CalendarDays,
//   Users,
//   Clock,
//   CheckCircle,
//   XCircle,
//   Video,
//   Search,
//   RefreshCw,
//   UserRound,
//   LogOut,
// } from "lucide-react";

// const API_URL = "http://localhost:5000/api";

// const DoctorDashboard = ({ onLogout }) => {
//   const navigate = useNavigate();

//   const [appointments, setAppointments] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [search, setSearch] = useState("");
//   const [statusFilter, setStatusFilter] = useState("ALL");
//   const [updatingId, setUpdatingId] = useState(null);

//   const token = localStorage.getItem("femmelyToken");

//   // Fetch appointments belonging to the logged-in doctor
//   const fetchAppointments = async () => {
//     try {
//       setLoading(true);
//       setError("");

//       const response = await axios.get(
//         `${API_URL}/appointments/doctor-appointments`,
//         {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         }
//       );
//       console.log("appointment data is", response)
//       console.log("Appointment Id is ", response.data.appointments[0]._id)
//       setAppointments(response.data.appointments || response.data);
//     } catch (err) {
//       console.error("Error fetching appointments:", err);
//       setError(
//         err.response?.data?.message ||
//         "Unable to load appointments. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchAppointments();
//   }, []);

//   // Update appointment status
//   const updateStatus = async (appointmentId, status) => {
//     try {
//       setUpdatingId(appointmentId);

//       await axios.put(
//         `${API_URL}/appointments/${appointmentId}/status`,
//         { status },
//         {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         }
//       );

//       // Update the appointment locally after successful API response
//       setAppointments((prev) =>
//         prev.map((appointment) =>
//           appointment._id === appointmentId
//             ? { ...appointment, status }
//             : appointment
//         )
//       );
//     } catch (err) {
//       console.error("Status update error:", err);
//       alert(
//         err.response?.data?.message ||
//         "Could not update appointment status."
//       );
//     } finally {
//       setUpdatingId(null);
//     }
//   };

//   // Dashboard statistics
//   const totalAppointments = appointments.length;

//   const pendingAppointments = appointments.filter(
//     (a) => a.status === "PENDING"
//   ).length;

//   const confirmedAppointments = appointments.filter(
//     (a) => a.status === "CONFIRMED"
//   ).length;

//   const completedAppointments = appointments.filter(
//     (a) => a.status === "COMPLETED"
//   ).length;

//   // Search and filter appointments
//   const filteredAppointments = useMemo(() => {
//     return appointments.filter((appointment) => {
//       const patient = appointment.patientId || {};

//       const patientName = patient.name || "";
//       const patientEmail = patient.email || "";

//       const matchesSearch =
//         patientName.toLowerCase().includes(search.toLowerCase()) ||
//         patientEmail.toLowerCase().includes(search.toLowerCase());

//       const matchesStatus =
//         statusFilter === "ALL" ||
//         appointment.status === statusFilter;

//       return matchesSearch && matchesStatus;
//     });
//   }, [appointments, search, statusFilter]);

//   const formatDate = (date) => {
//     if (!date) return "Not specified";

//     return new Date(date).toLocaleDateString("en-IN", {
//       day: "numeric",
//       month: "short",
//       year: "numeric",
//     });
//   };

//   const getStatusStyle = (status) => {
//     switch (status) {
//       case "PENDING":
//         return "bg-yellow-100 text-yellow-700";

//       case "CONFIRMED":
//         return "bg-green-100 text-green-700";

//       case "COMPLETED":
//         return "bg-blue-100 text-blue-700";

//       case "REJECTED":
//         return "bg-red-100 text-red-700";

//       default:
//         return "bg-gray-100 text-gray-700";
//     }
//   };

//   const statCards = [
//     {
//       title: "Total Appointments",
//       value: totalAppointments,
//       icon: CalendarDays,
//       color: "bg-pink-100 text-pink-600",
//     },
//     {
//       title: "Pending Requests",
//       value: pendingAppointments,
//       icon: Clock,
//       color: "bg-yellow-100 text-yellow-600",
//     },
//     {
//       title: "Confirmed",
//       value: confirmedAppointments,
//       icon: CheckCircle,
//       color: "bg-green-100 text-green-600",
//     },
//     {
//       title: "Completed",
//       value: completedAppointments,
//       icon: Users,
//       color: "bg-blue-100 text-blue-600",
//     },
//   ];

//   return (
//     <div className="min-h-screen bg-[#fffafa] px-[10px] py-6 md:px-5">

//       {/* Header */}
//       <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
//         <div>
//           <p className="mb-2 flex items-center gap-2 text-sm font-bold tracking-wider text-pink-600">
//             <Stethoscope size={19} />
//             YOUR HEALTHCARE PARTNERS
//           </p>

//           <h1 className="text-3xl font-bold text-slate-800">
//             Doctor Dashboard
//           </h1>

//           <p className="mt-2 text-gray-500">
//             Manage your patient appointments and consultations.
//           </p>
//         </div>

//         <div className="flex items-center gap-3">
//           <button
//             onClick={fetchAppointments}
//             className="flex items-center justify-center gap-2 rounded-xl border border-pink-100 bg-white px-4 py-3 text-sm font-semibold text-pink-600 shadow-sm transition hover:bg-pink-50"
//           >
//             <RefreshCw size={17} />
//             Refresh
//           </button>

//           {onLogout && (
//             <button
//               onClick={onLogout}
//               className="flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-white px-4 py-3 text-sm font-semibold text-red-500 shadow-sm transition hover:bg-red-50"
//             >
//               <LogOut size={17} />
//               Logout
//             </button>
//           )}
//         </div>
//       </div>

//       {/* Welcome Banner */}
//       <div className="mb-8 flex items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 px-7 py-9 text-white shadow-sm md:px-12">
//         <div>
//           <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
//             <Stethoscope size={19} />
//             DOCTOR PORTAL
//           </p>

//           <h2 className="text-2xl font-bold md:text-3xl">
//             Welcome Back, Doctor!
//           </h2>

//           <p className="mt-3 max-w-xl text-sm text-pink-50 md:text-base">
//             Your patients are waiting. Manage appointments, respond to
//             requests and provide quality healthcare.
//           </p>
//         </div>

//         <Stethoscope
//           size={85}
//           className="hidden shrink-0 text-pink-100 opacity-60 md:block"
//         />
//       </div>

//       {/* Statistics */}
//       <div className="mb-9 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
//         {statCards.map((card) => {
//           const Icon = card.icon;

//           return (
//             <div
//               key={card.title}
//               className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
//             >
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm text-gray-500">{card.title}</p>
//                   <h3 className="mt-2 text-3xl font-bold text-slate-800">
//                     {card.value}
//                   </h3>
//                 </div>

//                 <div className={`rounded-xl p-4 ${card.color}`}>
//                   <Icon size={25} />
//                 </div>
//               </div>
//             </div>
//           );
//         })}
//       </div>

//       {/* Appointments Section */}
//       <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm md:p-7">

//         <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
//           <div>
//             <h2 className="text-xl font-bold text-slate-800">
//               Patient Appointments
//             </h2>

//             <p className="mt-1 text-sm text-gray-500">
//               View and manage all appointments booked by your patients.
//             </p>
//           </div>

//           {/* Search */}
//           <div className="relative w-full lg:w-80">
//             <Search
//               size={19}
//               className="absolute left-4 top-1/2 -translate-y-1/2 text-pink-500"
//             />

//             <input
//               type="text"
//               placeholder="Search patient name or email..."
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
//               className="w-full rounded-xl border border-pink-100 bg-[#fffafa] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
//             />
//           </div>
//         </div>

//         {/* Status Filter */}
//         <div className="mb-6 flex flex-wrap gap-2">
//           {["ALL", "PENDING", "CONFIRMED", "COMPLETED", "REJECTED"].map(
//             (status) => (
//               <button
//                 key={status}
//                 onClick={() => setStatusFilter(status)}
//                 className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
//                   statusFilter === status
//                     ? "bg-pink-500 text-white shadow-sm"
//                     : "bg-pink-50 text-gray-600 hover:bg-pink-100"
//                 }`}
//               >
//                 {status === "ALL" ? "All Appointments" : status}
//               </button>
//             )
//           )}
//         </div>

//         {/* Loading */}
//         {loading && (
//           <div className="py-16 text-center text-pink-600">
//             <RefreshCw className="mx-auto mb-3 animate-spin" size={28} />
//             <p>Loading appointments...</p>
//           </div>
//         )}

//         {/* Error */}
//         {!loading && error && (
//           <div className="rounded-xl bg-red-50 p-5 text-center text-sm text-red-600">
//             {error}
//             <button
//               onClick={fetchAppointments}
//               className="ml-2 font-bold underline"
//             >
//               Retry
//             </button>
//           </div>
//         )}

//         {/* Empty State */}
//         {!loading && !error && filteredAppointments.length === 0 && (
//           <div className="py-16 text-center">
//             <CalendarDays
//               size={45}
//               className="mx-auto mb-3 text-pink-300"
//             />

//             <h3 className="text-lg font-semibold text-slate-700">
//               No appointments found
//             </h3>

//             <p className="mt-1 text-sm text-gray-500">
//               Patient appointments will appear here when they are booked.
//             </p>
//           </div>
//         )}

//         {/* Appointment Cards */}
//         {!loading && !error && filteredAppointments.length > 0 && (
//           <div className="space-y-4">
//             {filteredAppointments.map((appointment) => {
//               const patient = appointment.patientId || {};

//               return (
//                 <div
//                   key={appointment._id}
//                   className="rounded-2xl border border-pink-100 bg-[#fffdfd] p-5 transition hover:border-pink-200 hover:shadow-sm"
//                 >
//                   <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">

//                     {/* Patient Details */}
//                     <div className="flex items-start gap-4">
//                       <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-pink-100 text-pink-600">
//                         <UserRound size={27} />
//                       </div>

//                       <div>
//                         <h3 className="text-lg font-bold text-slate-800">
//                           {patient.name || "Patient"}
//                         </h3>

//                         <p className="mt-1 text-sm text-gray-500">
//                           {patient.email || "Email not available"}
//                         </p>

//                         <div className="mt-3 flex flex-wrap gap-2">
//                           <span className="rounded-lg bg-pink-50 px-3 py-1 text-xs font-medium text-pink-600">
//                             {appointment.consultationType || "Consultation"}
//                           </span>

//                           <span
//                             className={`rounded-lg px-3 py-1 text-xs font-semibold ${getStatusStyle(
//                               appointment.status
//                             )}`}
//                           >
//                             {appointment.status}
//                           </span>
//                         </div>
//                       </div>
//                     </div>

//                     {/* Appointment Details */}
//                     <div className="grid grid-cols-2 gap-4 text-sm md:min-w-[300px]">
//                       <div>
//                         <p className="mb-1 flex items-center gap-2 text-gray-400">
//                           <CalendarDays size={15} />
//                           Date
//                         </p>

//                         <p className="font-semibold text-slate-700">
//                           {formatDate(appointment.appointmentDate)}
//                         </p>
//                       </div>

//                       <div>
//                         <p className="mb-1 flex items-center gap-2 text-gray-400">
//                           <Clock size={15} />
//                           Time
//                         </p>

//                         <p className="font-semibold text-slate-700">
//                           {appointment.timeSlot || "Not specified"}
//                         </p>
//                       </div>
//                     </div>

//                     {/* Actions */}
//                     <div className="flex flex-wrap items-center gap-2">
//                       {appointment.status === "PENDING" && (
//                         <>
//                           <button
//                             disabled={updatingId === appointment._id}
//                             onClick={() =>
//                               updateStatus(appointment._id, "CONFIRMED")
//                             }
//                             className="flex items-center gap-2 rounded-xl bg-green-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-600 disabled:opacity-50"
//                           >
//                             <CheckCircle size={16} />
//                             Accept
//                           </button>

//                           <button
//                             disabled={updatingId === appointment._id}
//                             onClick={() =>
//                               updateStatus(appointment._id, "REJECTED")
//                             }
//                             className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
//                           >
//                             <XCircle size={16} />
//                             Reject
//                           </button>
//                         </>
//                       )}

//                       {appointment.status === "CONFIRMED" &&
//                         appointment.consultationType === "VIDEO" && (
//                           <button
//                             onClick={() =>
//                               navigate(`/video-call/${appointment._id}`)
//                             }
//                             className="flex items-center gap-2 rounded-xl bg-pink-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600"
//                           >
//                             <Video size={17} />
//                             Join Call
//                           </button>
//                         )}

//                       {appointment.status === "CONFIRMED" &&
//                         appointment.consultationType !== "VIDEO" && (
//                           <span className="text-sm font-medium text-green-600">
//                             Appointment Confirmed
//                           </span>
//                         )}

//                       {appointment.status === "COMPLETED" && (
//                         <span className="text-sm font-medium text-blue-600">
//                           Completed
//                         </span>
//                       )}

//                       {appointment.status === "REJECTED" && (
//                         <span className="text-sm font-medium text-red-500">
//                           Rejected
//                         </span>
//                       )}
//                     </div>
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         )}

//         {/* Footer */}
//         {!loading && !error && appointments.length > 0 && (
//           <p className="mt-6 text-sm text-gray-400">
//             Showing {filteredAppointments.length} of {appointments.length} appointments
//           </p>
//         )}
//       </div>
//     </div>
//   );
// };

// export default DoctorDashboard;



import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import {
  Stethoscope,
  CalendarDays,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Video,
  Search,
  RefreshCw,
  UserRound,
  LogOut,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const DoctorDashboard = ({ onLogout }) => {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [updatingId, setUpdatingId] = useState(null);

  // Fetch appointments belonging to the logged-in doctor
  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("femmelyToken");

      if (!token) {
        setError("Please login again.");
        setAppointments([]);
        return;
      }

      const response = await axios.get(
        `${API_URL}/appointments/doctor-appointments`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("Backend response:", response.data);

      // Handle both possible response formats
      const appointmentList = Array.isArray(response.data)
        ? response.data
        : response.data.appointments || [];

      // Debug appointment IDs
      appointmentList.forEach((appointment) => {
        console.log("Appointment:", appointment);
        console.log("Appointment ID:", appointment._id);
      });

      setAppointments(appointmentList);

    } catch (err) {
      console.error("Error fetching appointments:", err);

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

  // Update appointment status
  const updateStatus = async (appointmentId, status) => {
    try {
      setUpdatingId(appointmentId);

      const token = localStorage.getItem("femmelyToken");

      await axios.put(
        `${API_URL}/appointments/${appointmentId}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update local appointment state
      setAppointments((prev) =>
        prev.map((appointment) =>
          appointment._id === appointmentId
            ? { ...appointment, status }
            : appointment
        )
      );

    } catch (err) {
      console.error("Status update error:", err);

      alert(
        err.response?.data?.message ||
          "Could not update appointment status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Join video consultation
  const joinVideoCall = (appointment) => {
    const appointmentId = appointment?._id;

    if (!appointmentId) {
      console.error("Appointment ID is missing:", appointment);
      alert("Appointment ID not found. Please refresh appointments.");
      return;
    }

    console.log("Joining video call...");
    console.log("Appointment ID:", appointmentId);

    // Navigate with MongoDB appointment ID
    navigate(`/video-call/${appointmentId}`);
  };

  // Dashboard statistics
  const totalAppointments = appointments.length;

  const pendingAppointments = appointments.filter(
    (a) => a.status === "PENDING"
  ).length;

  const confirmedAppointments = appointments.filter(
    (a) => a.status === "CONFIRMED"
  ).length;

  const completedAppointments = appointments.filter(
    (a) => a.status === "COMPLETED"
  ).length;

  // Search and filter appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const patient = appointment.patientId || {};

      const patientName = patient.name || "";
      const patientEmail = patient.email || "";

      const matchesSearch =
        patientName.toLowerCase().includes(search.toLowerCase()) ||
        patientEmail.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" ||
        appointment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [appointments, search, statusFilter]);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Status styling
  const getStatusStyle = (status) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-700";

      case "CONFIRMED":
        return "bg-green-100 text-green-700";

      case "COMPLETED":
        return "bg-blue-100 text-blue-700";

      case "REJECTED":
        return "bg-red-100 text-red-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Dashboard statistic cards
  const statCards = [
    {
      title: "Total Appointments",
      value: totalAppointments,
      icon: CalendarDays,
      color: "bg-pink-100 text-pink-600",
    },
    {
      title: "Pending Requests",
      value: pendingAppointments,
      icon: Clock,
      color: "bg-yellow-100 text-yellow-600",
    },
    {
      title: "Confirmed",
      value: confirmedAppointments,
      icon: CheckCircle,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Completed",
      value: completedAppointments,
      icon: Users,
      color: "bg-blue-100 text-blue-600",
    },
  ];

  return (
    <div className="min-h-screen bg-[#fffafa] px-[10px] py-6 md:px-5">

      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-bold tracking-wider text-pink-600">
            <Stethoscope size={19} />
            YOUR HEALTHCARE PARTNERS
          </p>

          <h1 className="text-3xl font-bold text-slate-800">
            Doctor Dashboard
          </h1>

          <p className="mt-2 text-gray-500">
            Manage your patient appointments and consultations.
          </p>
        </div>

        <div className="flex items-center gap-3">

          <button
            onClick={fetchAppointments}
            className="flex items-center justify-center gap-2 rounded-xl border border-pink-100 bg-white px-4 py-3 text-sm font-semibold text-pink-600 shadow-sm transition hover:bg-pink-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-white px-4 py-3 text-sm font-semibold text-red-500 shadow-sm transition hover:bg-red-50"
            >
              <LogOut size={17} />
              Logout
            </button>
          )}

        </div>
      </div>

      {/* Welcome Banner */}
      <div className="mb-8 flex items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 px-7 py-9 text-white shadow-sm md:px-12">

        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Stethoscope size={19} />
            DOCTOR PORTAL
          </p>

          <h2 className="text-2xl font-bold md:text-3xl">
            Welcome Back, Doctor!
          </h2>

          <p className="mt-3 max-w-xl text-sm text-pink-50 md:text-base">
            Your patients are waiting. Manage appointments, respond to
            requests and provide quality healthcare.
          </p>
        </div>

        <Stethoscope
          size={85}
          className="hidden shrink-0 text-pink-100 opacity-60 md:block"
        />
      </div>

      {/* Statistics */}
      <div className="mb-9 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm text-gray-500">
                    {card.title}
                  </p>

                  <h3 className="mt-2 text-3xl font-bold text-slate-800">
                    {card.value}
                  </h3>
                </div>

                <div className={`rounded-xl p-4 ${card.color}`}>
                  <Icon size={25} />
                </div>

              </div>
            </div>
          );
        })}

      </div>

      {/* Appointments Section */}
      <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm md:p-7">

        {/* Heading and Search */}
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Patient Appointments
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              View and manage all appointments booked by your patients.
            </p>
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-80">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-pink-500"
            />

            <input
              type="text"
              placeholder="Search patient name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-pink-100 bg-[#fffafa] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
            />

          </div>
        </div>

        {/* Status Filter */}
        <div className="mb-6 flex flex-wrap gap-2">

          {["ALL", "PENDING", "CONFIRMED", "COMPLETED", "REJECTED"].map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  statusFilter === status
                    ? "bg-pink-500 text-white shadow-sm"
                    : "bg-pink-50 text-gray-600 hover:bg-pink-100"
                }`}
              >
                {status === "ALL" ? "All Appointments" : status}
              </button>
            )
          )}

        </div>

        {/* Loading */}
        {loading && (
          <div className="py-16 text-center text-pink-600">
            <RefreshCw className="mx-auto mb-3 animate-spin" size={28} />
            <p>Loading appointments...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-xl bg-red-50 p-5 text-center text-sm text-red-600">

            {error}

            <button
              onClick={fetchAppointments}
              className="ml-2 font-bold underline"
            >
              Retry
            </button>

          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredAppointments.length === 0 && (
          <div className="py-16 text-center">

            <CalendarDays
              size={45}
              className="mx-auto mb-3 text-pink-300"
            />

            <h3 className="text-lg font-semibold text-slate-700">
              No appointments found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Patient appointments will appear here when they are booked.
            </p>

          </div>
        )}

        {/* Appointment Cards */}
        {!loading && !error && filteredAppointments.length > 0 && (

          <div className="space-y-4">

            {filteredAppointments.map((appointment) => {

              const patient =
                appointment.patientId &&
                typeof appointment.patientId === "object"
                  ? appointment.patientId
                  : {};

              return (

                <div
                  key={appointment._id}
                  className="rounded-2xl border border-pink-100 bg-[#fffdfd] p-5 transition hover:border-pink-200 hover:shadow-sm"
                >

                  <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">

                    {/* Patient Details */}
                    <div className="flex items-start gap-4">

                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-pink-100 text-pink-600">
                        <UserRound size={27} />
                      </div>

                      <div>

                        <h3 className="text-lg font-bold text-slate-800">
                          {patient.name || "Patient"}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {patient.email || "Email not available"}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">

                          <span className="rounded-lg bg-pink-50 px-3 py-1 text-xs font-medium text-pink-600">
                            {appointment.consultationType || "Consultation"}
                          </span>

                          <span
                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              appointment.status
                            )}`}
                          >
                            {appointment.status}
                          </span>

                        </div>

                      </div>
                    </div>

                    {/* Appointment Details */}
                    <div className="grid grid-cols-2 gap-4 text-sm md:min-w-[300px]">

                      <div>
                        <p className="mb-1 flex items-center gap-2 text-gray-400">
                          <CalendarDays size={15} />
                          Date
                        </p>

                        <p className="font-semibold text-slate-700">
                          {formatDate(appointment.appointmentDate)}
                        </p>
                      </div>

                      <div>
                        <p className="mb-1 flex items-center gap-2 text-gray-400">
                          <Clock size={15} />
                          Time
                        </p>

                        <p className="font-semibold text-slate-700">
                          {appointment.timeSlot || "Not specified"}
                        </p>
                      </div>

                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2">

                      {/* Accept and Reject */}
                      {appointment.status === "PENDING" && (
                        <>

                          <button
                            disabled={updatingId === appointment._id}
                            onClick={() =>
                              updateStatus(
                                appointment._id,
                                "CONFIRMED"
                              )
                            }
                            className="flex items-center gap-2 rounded-xl bg-green-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-600 disabled:opacity-50"
                          >
                            <CheckCircle size={16} />
                            Accept
                          </button>

                          <button
                            disabled={updatingId === appointment._id}
                            onClick={() =>
                              updateStatus(
                                appointment._id,
                                "REJECTED"
                              )
                            }
                            className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle size={16} />
                            Reject
                          </button>

                        </>
                      )}

                      {/* Join Video Call */}
                      {appointment.status === "CONFIRMED" &&
                        appointment.consultationType === "VIDEO" && (

                          <button
                            disabled={!appointment._id}
                            onClick={() => joinVideoCall(appointment)}
                            className="flex items-center gap-2 rounded-xl bg-pink-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Video size={17} />
                            Join Call
                          </button>

                        )}

                      {/* Confirmed Non-Video Appointment */}
                      {appointment.status === "CONFIRMED" &&
                        appointment.consultationType !== "VIDEO" && (

                          <span className="text-sm font-medium text-green-600">
                            Appointment Confirmed
                          </span>

                        )}

                      {/* Completed */}
                      {appointment.status === "COMPLETED" && (
                        <span className="text-sm font-medium text-blue-600">
                          Completed
                        </span>
                      )}

                      {/* Rejected */}
                      {appointment.status === "REJECTED" && (
                        <span className="text-sm font-medium text-red-500">
                          Rejected
                        </span>
                      )}

                    </div>

                  </div>

                </div>

              );
            })}

          </div>
        )}

        {/* Footer */}
        {!loading && !error && appointments.length > 0 && (
          <p className="mt-6 text-sm text-gray-400">
            Showing {filteredAppointments.length} of {appointments.length} appointments
          </p>
        )}

      </div>
    </div>
  );
};

export default DoctorDashboard;
