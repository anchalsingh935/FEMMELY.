import { useState } from "react";
import {
    Heart,
    LayoutDashboard,
    MessageCircle,
    Stethoscope,
    BookHeart,
    Settings,
    LogOut,
    Menu,
    Sparkles,
    ArrowRight,
    CalendarDays,
} from "lucide-react";
import ChatAssistant from "./ChatAssistant";
import ChatHistory from "./ChatHistory";
import FindDoctors from "./FindDoctors";
import MyAppointments from "./MyAppointments";
import WellnessTracker from "./WellnessTracker";
function Dashboard({ onLogout, user }) {
    const [showChat, setShowChat] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [selectedConversationId, setSelectedConversationId] = useState(null);
    const [showDoctors, setShowDoctors] = useState(false);
    const [showAppointments, setShowAppointments] = useState(false);
    const [showWellness, setShowWellness] = useState(false);

    if (showChat) {
        return (
            <ChatAssistant
                onBack={() => setShowChat(false)}
                conversationId={selectedConversationId}
            />
        );
    }

    if (showHistory) {
        return (
            <ChatHistory
                onBack={() => setShowHistory(false)}
                onSelectConversation={(id) => {
                    setSelectedConversationId(id);
                    setShowHistory(false);
                    setShowChat(true);
                }}
            />
        );
    }

    if (showAppointments) {
        return <MyAppointments onBack={() => setShowAppointments(false)} />;
    }

    if (showDoctors) {
        return (
            <FindDoctors
                onBack={() => setShowDoctors(false)}
            />
        );
    }
    if (showWellness) {
    return (
        <WellnessTracker
            onBack={() => setShowWellness(false)}
        />
    );
}

    return (
        <div className="min-h-screen bg-[#fff8f7] flex">

            {/* Sidebar */}
            <aside className="hidden md:flex w-64 bg-white border-r border-pink-100 p-6 flex-col">

                <h1 className="text-3xl font-bold text-pink-600 mb-10">
                    Femmely
                </h1>

                <nav className="space-y-3">

                    <a className="flex items-center gap-3 bg-pink-100 text-pink-700 p-3 rounded-xl font-medium">
                        <LayoutDashboard size={20} />
                        Dashboard
                    </a>

                    <button
                        onClick={() => setShowChat(true)}
                        className="w-full flex items-center gap-3 text-gray-600 p-3 rounded-xl hover:bg-pink-50"
                    >
                        <MessageCircle size={20} />
                        AI Assistant
                    </button>

                    <button
                        onClick={() => setShowHistory(true)}
                        className="w-full flex items-center gap-3 text-gray-600 p-3 rounded-xl hover:bg-pink-50"
                    >
                        <MessageCircle size={20} />
                        Chat History
                    </button>

                    <button
                        onClick={() => setShowDoctors(true)}
                        className="flex items-center gap-3 text-gray-600 p-3 rounded-xl hover:bg-pink-50">
                        <Stethoscope size={20} />
                        Find Doctors
                    </button>

                    <button
                        onClick={() => setShowAppointments(true)}
                        className="w-full flex items-center gap-3 text-gray-600 p-3 rounded-xl hover:bg-pink-50"
                    >
                        <CalendarDays size={20} />
                        My Appointments
                    </button>

                    <button
    onClick={() => setShowWellness(true)}
    className="w-full flex items-center gap-3 text-gray-600 p-3 rounded-xl hover:bg-pink-50"
>
    <BookHeart size={20} />
    My Health Space
</button>

                </nav>

                <div className="mt-auto space-y-3">

                    <a className="flex items-center gap-3 text-gray-600 p-3">
                        <Settings size={20} />
                        Settings
                    </a>
                    <button
                        onClick={onLogout}
                        className="flex items-center gap-3 text-red-500 p-3"
                    >

                        <LogOut size={20} />
                        Logout
                    </button>

                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-5 md:p-10">

                <header className="flex justify-between items-center mb-10">

                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">
                            Welcome, {user?.name || "to Femmely"}!
                        </h2>
                        <p className="text-gray-500 mt-1">
                            Your health and wellbeing matter.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">

                        <div className="w-11 h-11 rounded-full bg-pink-100 flex items-center justify-center text-pink-600">
                            <Heart size={22} />
                        </div>

                        <span className="hidden sm:block font-medium text-gray-700">
                            {user?.name || "My Profile"}
                        </span>

                    </div>

                </header>

                {/* Welcome Banner */}
                <section className="bg-gradient-to-r from-pink-500 to-rose-400 rounded-3xl p-7 md:p-10 text-white mb-8">

                    <div className="max-w-xl">

                        <div className="flex items-center gap-2 mb-3">
                            <Sparkles size={20} />
                            <span className="text-sm font-medium">
                                Your Personal Wellness Space
                            </span>
                        </div>

                        <h2 className="text-3xl font-bold mb-3">
                            You are not alone.
                        </h2>

                        <p className="text-pink-50 mb-6">
                            Share your concerns, understand your wellbeing
                            and take a step towards better health.
                        </p>

                        <button className="bg-white text-pink-600 px-5 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-pink-50">
                            Explore Femmely
                            <ArrowRight size={18} />
                        </button>

                    </div>

                </section>

                {/* Feature Cards */}
                <h3 className="text-xl font-bold text-gray-800 mb-5">
                    Explore Your Wellness Space
                </h3>

                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-50">
                        <div className="w-12 h-12 bg-pink-100 text-pink-600 rounded-xl flex items-center justify-center mb-4">
                            <MessageCircle size={24} />
                        </div>

                        <h4 className="font-bold text-gray-800 text-lg mb-2">
                            AI Health Assistant
                        </h4>

                        <p className="text-gray-500 text-sm mb-5">
                            Share your health concerns and get helpful information.
                        </p>

                        <button
                            onClick={() => setShowChat(true)}
                            className="text-pink-600 font-semibold flex items-center gap-2"
                        >
                            Start Conversation <ArrowRight size={16} />
                        </button>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-50">
                        <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center mb-4">
                            <Stethoscope size={24} />
                        </div>

                        <h4 className="font-bold text-gray-800 text-lg mb-2">
                            Find Doctors
                        </h4>

                        <p className="text-gray-500 text-sm mb-5">
                            Explore doctor information and healthcare support.
                        </p>

                        <button className="text-pink-600 font-semibold flex items-center gap-2">
                            Explore Doctors <ArrowRight size={16} />
                        </button>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-50">
                        <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center mb-4">
                            <BookHeart size={24} />
                        </div>

                        <h4 className="font-bold text-gray-800 text-lg mb-2">
                            My Health Space
                        </h4>

                        <p className="text-gray-500 text-sm mb-5">
                            Keep track of your personal wellness journey.
                        </p>

                        <button
    onClick={() => setShowWellness(true)}
    className="text-pink-600 font-semibold flex items-center gap-2"
>
    Explore My Space <ArrowRight size={16} />
</button>
                    </div>

                </section>

                <footer className="text-center text-gray-400 text-sm mt-12">
                    Made with care by Femmely ❤️
                </footer>

            </main>

        </div>
    );
}

export default Dashboard;
