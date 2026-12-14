
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ZegoUIKitPrebuilt } from "@zegocloud/zego-uikit-prebuilt";
import { ArrowLeft, RefreshCw } from "lucide-react";

const API_URL = "http://localhost:5000/api";

const VideoCall = ({ appointmentId }) => {
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let zp = null;
    let cancelled = false;

    const startCall = async () => {
      try {
        console.log("Current URL:", window.location.href);
        console.log("Appointment ID:", appointmentId);

        if (!appointmentId) {
          throw new Error("Appointment ID is missing.");
        }

        const token = localStorage.getItem("femmelyToken");

        if (!token) {
          throw new Error("Please login before joining the video call.");
        }

        const response = await axios.get(
          `${API_URL}/video/token/${appointmentId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (cancelled) return;

        const data = response.data;

        console.log("Video token response:", data);

        if (
          !data.appId ||
          !data.token ||
          !data.roomId ||
          !data.userId ||
          !data.userName
        ) {
          throw new Error("Invalid video call credentials from server.");
        }

        const kitToken =
          ZegoUIKitPrebuilt.generateKitTokenForProduction(
            data.appId,
            data.token,
            data.roomId,
            data.userId,
            data.userName
          );

        zp = ZegoUIKitPrebuilt.create(kitToken);

        if (cancelled) {
          zp.destroy();
          return;
        }

        await zp.joinRoom({
          container: containerRef.current,

          scenario: {
            mode: ZegoUIKitPrebuilt.OneONoneCall,
          },

          showPreJoinView: true,
          showScreenSharingButton: false,

          onLeaveRoom: () => {
            navigate("/", { replace: true });
          },
        });

        if (!cancelled) {
          setStatus("ready");
        }

      } catch (err) {
        if (cancelled) return;

        console.error("Video call error:", err);

        setError(
          err.response?.data?.message ||
          err.message ||
          "Could not start the video call. Please try again."
        );

        setStatus("error");
      }
    };

    startCall();

    return () => {
      cancelled = true;

      if (zp) {
        zp.destroy();
      }
    };

  }, [appointmentId, navigate]);

  return (
    <div className="min-h-screen bg-[#fff8f7]">

      {status === "loading" && (
        <div className="flex min-h-screen flex-col items-center justify-center text-pink-600">
          <RefreshCw className="mb-3 animate-spin" size={28} />
          <p>Connecting to your video consultation...</p>
        </div>
      )}

      {status === "error" && (
        <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">

          <p className="mb-5 max-w-md rounded-xl bg-red-50 p-5 text-sm text-red-600">
            {error}
          </p>

          <button
            onClick={() => navigate("/", { replace: true })}
            className="flex items-center gap-2 font-semibold text-pink-600"
          >
            <ArrowLeft size={18} />
            Back to dashboard
          </button>

        </div>
      )}

      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: status === "ready" ? "100vh" : 0,
        }}
      />

    </div>
  );
};

export default VideoCall;
