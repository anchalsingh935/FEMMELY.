
import { useState, useEffect } from "react";
import axios from "axios";
import { useMatch } from "react-router-dom";
import Dashboard from "./components/Dashboard";
import DoctorDashboard from "./components/DoctorDashboard";
import VideoCall from "./components/VideoCall";
const API_URL = "http://localhost:5000/api/auth";

const specializations = [
  "Gynecologist",
  "Dermatologist",
  "Psychologist",
  "Nutritionist",
  "General Physician",
];

function App() {
  const videoMatch = useMatch("/video-call/:appointmentId");
  const [isLogin, setIsLogin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [formData, setFormData] = useState({
    role:"patient",
    name: "",
    email: "",
    password: "",
    language: "en",
    // doctor only
    specialization: "",
    gender: "female",
    fee: "",
    city: "",
    qualification: "",
    nmcRegNo: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem("femmelyToken");

      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const response = await axios.get(`${API_URL}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setUser(response.data);
        setIsAuthenticated(true);

      } catch (err) {
        localStorage.removeItem("femmelyToken");
        setIsAuthenticated(false);
        setUser(null);

      } finally {
        setAuthChecking(false);
      }
    };

    verifyUser();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);


    try {
      const endpoint = isLogin ? "/login" : "/signup";

      const response = await axios.post(
        `${API_URL}${endpoint}`,
        formData
      );

      localStorage.setItem("femmelyToken", response.data.token);

      setUser(response.data.user || response.data);
      setIsAuthenticated(true);

      setMessage(
        isLogin
          ? `Welcome back, ${response.data.name}!`
          : `Account created successfully, ${response.data.name}!`
      );

      setFormData({
        role:"patient",
        name: "",
        email: "",
        password: "",
        language: "en",
        specialization: "",
        gender: "female",
        fee: "",
        city: "",
        qualification: "",
        nmcRegNo: "",
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (authChecking) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fff8f7]">
      <p className="text-pink-600 font-semibold">
        Loading Femmely...
      </p>
    </div>
  );
}

const handleDoctorLogout = () => {
  localStorage.removeItem("femmelyToken");
  setUser(null);
  setIsAuthenticated(false);
  setIsLogin(true);
  setMessage("");
  setError("");
};

// Video call page (opened for both the patient and the doctor)
// if (isAuthenticated && videoMatch) {
//   return <VideoCall />;
// }
if (isAuthenticated && videoMatch) {
  return (
    <VideoCall
      appointmentId={videoMatch.params.appointmentId}
    />
  );
}

// Doctors see the doctor dashboard
if (isAuthenticated && user?.role === "doctor") {
  return <DoctorDashboard onLogout={handleDoctorLogout} />;
}

if (isAuthenticated) {
  return (
    <Dashboard
      user={user}
      onLogout={() => {
        localStorage.removeItem("femmelyToken");
        setUser(null);
        setIsAuthenticated(false);
        setIsLogin(true);
        setMessage("");
        setError("");
      }}
    />
  );
}



  return (
    <div className="min-h-screen bg-[#fff8f7] flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8">

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-pink-600">
            Femmely
          </h1>

          <p className="text-gray-500 mt-2">
            Your safe space, your voice, your health.
          </p>
        </div>

        <div className="flex bg-pink-50 rounded-xl p-1 mb-7">

          <button
            type="button"
            onClick={() => {
              setIsLogin(false);
              setMessage("");
              setError("");
            }}
            className={`w-1/2 py-3 rounded-lg font-semibold transition ${!isLogin
              ? "bg-pink-600 text-white shadow"
              : "text-gray-600"
              }`}
          >
            Sign Up
          </button>

          <button
            type="button"
            onClick={() => {
              setIsLogin(true);
              setMessage("");
              setError("");
            }}
            className={`w-1/2 py-3 rounded-lg font-semibold transition ${isLogin
              ? "bg-pink-600 text-white shadow"
              : "text-gray-600"
              }`}
          >
            Login
          </button>

        </div>

        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          {isLogin ? "Welcome Back!" : "Create Your Account"}
        </h2>

        <p className="text-gray-500 text-sm mb-6">
          {isLogin
            ? "Login to continue your journey with Femmely."
            : "Join Femmely and take a step towards better wellbeing."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          {!isLogin && (
            <div> 
              <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Role
              </label>

              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
              >
                <option value="doctor">doctor</option>
                <option value="patient">patient</option>
              </select>
            </div>

              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Name
              </label>

              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your name"
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
              className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
              minLength={6}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
            />
          </div>

          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Preferred Language
              </label>

              <select
                name="language"
                value={formData.language}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </select>
            </div>
          )}

          {!isLogin && formData.role === "doctor" && (
            <div className="space-y-4 border border-pink-100 bg-pink-50/40 rounded-2xl p-4">
              <p className="text-sm font-semibold text-pink-600">
                Doctor details
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Specialization
                </label>
                <select
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500 bg-white"
                >
                  <option value="">Select specialization</option>
                  {specializations.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gender
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500 bg-white"
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Consultation Fee (₹)
                </label>
                <input
                  type="number"
                  name="fee"
                  min="0"
                  value={formData.fee}
                  onChange={handleChange}
                  placeholder="e.g. 500"
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City
                </label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="e.g. Bareilly"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Qualification
                </label>
                <input
                  type="text"
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                  placeholder="e.g. MBBS, MD (OBG)"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Registration Number (optional)
                </label>
                <input
                  type="text"
                  name="nmcRegNo"
                  value={formData.nmcRegNo}
                  onChange={handleChange}
                  placeholder="e.g. DUMMY-001"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500 bg-white"
                />
                <p className="text-xs text-gray-400 mt-1">
                  If a doctor with this number is already in our records, your
                  account is linked to it and you will see its appointments.
                </p>
              </div>
            </div>
          )}

          {error && (
            <p className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
              {error}
            </p>
          )}

          {message && (
            <p className="text-green-700 text-sm bg-green-50 p-3 rounded-lg">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition"
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Login"
                : "Create Account"}
          </button>

        </form>

        <p className="text-center text-xs text-gray-400 mt-7">
          Your wellbeing matters. You are not alone.
        </p>

      </div>
    </div>
  );
}

export default App;
