import { useEffect, useState, useRef } from "react";
import {
    ArrowLeft,
    Droplets,
    Moon,
    Footprints,
    Heart,
    Sparkles,
    Send,
    Bot,
    User,
    Activity,
    CalendarDays,
    TrendingUp
} from "lucide-react";

const WELLNESS_API = "http://localhost:5000/api/wellness";

const getToken = () => localStorage.getItem("femmelyToken");

const getTodayDate = () => {
    const today = new Date();

    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};

function WellnessTracker({ onBack }) {
    const [formData, setFormData] = useState({
        waterMl: "",
        sleepHours: "",
        activityMinutes: "",
        mood: "",
        notes: ""
    });

    const [savedDate, setSavedDate] = useState("");
    const [messages, setMessages] = useState([]);
    const [chatInput, setChatInput] = useState("");
    const [selectedOptions, setSelectedOptions] = useState([]);
    const [saving, setSaving] = useState(false);
    const [chatLoading, setChatLoading] = useState(false);
    const [loadingEntry, setLoadingEntry] = useState(true);
    const [wellnessHistory, setWellnessHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [dateFilter, setDateFilter] = useState("7");
    const aiConversationRef = useRef(null);
    const latestMessageRef = useRef(null);
    const [shouldScrollToAI, setShouldScrollToAI] = useState(false);

    // Restore today's saved data and conversation
    useEffect(() => {
        const loadTodayEntry = async () => {
            const token = getToken();

            if (!token) {
                setLoadingEntry(false);
                return;
            }

            const date = getTodayDate();

            try {
                const response = await fetch(
                    `${WELLNESS_API}/${date}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();
                

                if (response.ok && data.success && data.entry) {
                    const entry = data.entry;

                    setFormData({
                        waterMl: entry.waterMl ?? "",
                        sleepHours: entry.sleepHours ?? "",
                        activityMinutes: entry.activityMinutes ?? "",
                        mood: entry.mood ?? "",
                        notes: entry.notes ?? ""
                    });

                    setSavedDate(date);
                    // Update dashboard history immediately after saving
if (data.entry) {
    setWellnessHistory((prev) => {
        const updatedHistory = [
            ...prev.filter((entry) => entry.date !== date),
            data.entry
        ];

        return updatedHistory.sort((a, b) =>
            a.date.localeCompare(b.date)
        );
    });
}
                    setMessages(entry.conversation || []);
                }
            } catch (error) {
                console.error("Wellness loading error:", error);
            } finally {
                setLoadingEntry(false);
            }
        };

        loadTodayEntry();
    }, []);

    // Load previous wellness records
useEffect(() => {
    const loadWellnessHistory = async () => {
        const token = getToken();

        if (!token) {
            setLoadingHistory(false);
            return;
        }

        try {
            const response = await fetch(WELLNESS_API, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load wellness history."
                );
            }

            setWellnessHistory(
                Array.isArray(data.entries) ? data.entries : []
            );

        } catch (error) {
            console.error("Wellness history error:", error);
        } finally {
            setLoadingHistory(false);
        }
    };

    loadWellnessHistory();
}, []);

// Dashboard calculations
const today = new Date();
today.setHours(0, 0, 0, 0);

const filteredHistory = wellnessHistory
    .filter((entry) => {
        if (!entry.date) return false;

        const [year, month, day] = entry.date.split("-").map(Number);
        const entryDate = new Date(year, month - 1, day);

        const days = Number(dateFilter);
        const startDate = new Date(today);
        startDate.setDate(today.getDate() - (days - 1));

        return entryDate >= startDate && entryDate <= today;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

const getAverage = (field) => {
    const values = filteredHistory
        .map((entry) => Number(entry[field]))
        .filter((value) => Number.isFinite(value));

    if (values.length === 0) return null;

    return (
        values.reduce((total, value) => total + value, 0) /
        values.length
    ).toFixed(1);
};

const averageWater = getAverage("waterMl");
const averageSleep = getAverage("sleepHours");
const averageActivity = getAverage("activityMinutes");

const latestMood = [...filteredHistory]
    .reverse()
    .find((entry) => entry.mood)?.mood || "No data";

const moodCounts = filteredHistory.reduce((counts, entry) => {
    if (entry.mood) {
        counts[entry.mood] = (counts[entry.mood] || 0) + 1;
    }

    return counts;
}, {});

const maxWater = Math.max(
    ...filteredHistory.map((entry) => Number(entry.waterMl) || 0),
    1
);

const maxSleep = Math.max(
    ...filteredHistory.map((entry) => Number(entry.sleepHours) || 0),
    1
);

const maxActivity = Math.max(
    ...filteredHistory.map((entry) => Number(entry.activityMinutes) || 0),
    1
);

// Automatically scroll to AI response
useEffect(() => {
    if (shouldScrollToAI && !chatLoading) {
        aiConversationRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        latestMessageRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

        setShouldScrollToAI(false);
    }
}, [messages, chatLoading, shouldScrollToAI]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Get the latest unanswered AI question
    const latestAssistantMessage = [...messages]
        .reverse()
        .find((message) => message.role === "assistant");

    const latestInteraction = latestAssistantMessage?.interaction;

    // Select or unselect an answer
    const handleOptionChange = (option) => {
        if (!latestInteraction) return;

        if (latestInteraction.allowMultiple) {
            setSelectedOptions((prev) =>
                prev.includes(option)
                    ? prev.filter((item) => item !== option)
                    : [...prev, option]
            );
        } else {
            setSelectedOptions([option]);
        }
    };

    // Send message and/or selected options to AI
    const sendCoachMessage = async (
        date,
        message,
        options = []
    ) => {
        const token = getToken();

        if (!token) {
            alert("Please login first.");
            return;
        }

        setChatLoading(true);
        setShouldScrollToAI(true);

        try {
            const response = await fetch(
                `${WELLNESS_API}/${date}/coach`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        message,
                        selectedOptions: options
                    })
                }
            );

            const data = await response.json();
            

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to get AI guidance."
                );
            }

            if (Array.isArray(data.conversation)) {
                setMessages(data.conversation);
            } else {
                setMessages((prev) => [
                    ...prev,
                    { role: "user", text: message },
                    {
                        role: "assistant",
                        text: data.reply,
                        interaction: data.interaction
                    }
                ]);
            }

            setSelectedOptions([]);
            setChatInput("");

        } catch (error) {
            console.error("Wellness Coach error:", error);
            alert(error.message);
        } finally {
            setChatLoading(false);
        }
    };

    // Save daily check-in
    const handleSubmit = async (e) => {
        e.preventDefault();

        const token = getToken();

        if (!token) {
            alert("Please login first.");
            return;
        }

        if (saving || chatLoading) return;

        const date = getTodayDate();

        setSaving(true);

        try {
            const response = await fetch(WELLNESS_API, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    date,
                    waterMl: Number(formData.waterMl),
                    sleepHours: Number(formData.sleepHours),
                    activityMinutes: Number(formData.activityMinutes),
                    mood: formData.mood,
                    notes: formData.notes
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to save check-in."
                );
            }

            setSavedDate(date);

            const previousMessages =
                data.entry?.conversation || [];

            setMessages(previousMessages);

            setSelectedOptions([]);

            alert("Your daily wellness check-in has been saved!");

            await sendCoachMessage(
                date,
                "I have just saved or updated my daily wellness check-in. Please review my latest wellness data and recent 7-day history along with our previous conversation. Identify any meaningful pattern or change. If something needs clarification, ask me ONE relevant and specific follow-up question. If there is no concerning pattern, ask one gentle question about my wellbeing. Do not repeat an earlier question or make a medical diagnosis."
            );

        } catch (error) {
            console.error("Wellness save error:", error);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    };

    // Submit selected options and optional custom answer
    const handleChatSubmit = async (e) => {
        e.preventDefault();

        const message = chatInput.trim();

        if (
            (!message && selectedOptions.length === 0) ||
            !savedDate ||
            chatLoading ||
            saving
        ) {
            return;
        }

        await sendCoachMessage(
            savedDate,
            message,
            selectedOptions
        );
    };

    return (
        <div className="min-h-screen bg-[#fff8f7] p-5 md:p-10">

            <button
                onClick={onBack}
                className="flex items-center gap-2 text-pink-600 font-semibold mb-8"
            >
                <ArrowLeft size={20} />
                Back to Dashboard
            </button>

            <div className="max-w-3xl mx-auto">

                <div className="mb-8">
                    <div className="flex items-center gap-2 text-pink-600 mb-3">
                        <Sparkles size={22} />
                        <span className="font-semibold">
                            Smart Wellness Companion
                        </span>
                    </div>

                    <h1 className="text-3xl font-bold text-gray-800">
                        Daily Wellness Check-in
                    </h1>

                    <p className="text-gray-500 mt-2">
                        Tell us about your day. Small steps towards
                        better wellbeing matter.
                    </p>
                </div>


{/* SMART WELLNESS DASHBOARD */}
<div className="mb-10 space-y-6">

    {/* Dashboard Heading and Filter */}
    <div className="bg-white rounded-3xl border border-pink-100 shadow-sm p-6">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

            <div>
                <div className="flex items-center gap-2 text-pink-600 mb-2">
                    <Activity size={22} />
                    <span className="font-semibold">Your Health Overview</span>
                </div>

                <h2 className="text-2xl font-bold text-gray-800">
                    Smart Wellness Dashboard
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                    Track your daily habits and wellness patterns.
                </p>
            </div>

            <div className="flex items-center gap-2">
                <CalendarDays size={19} className="text-pink-600" />

                <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="border border-pink-200 rounded-xl p-3 text-sm outline-none focus:border-pink-500 bg-white"
                >
                    <option value="1">Today</option>
                    <option value="7">Last 7 Days</option>
                    <option value="30">Last 30 Days</option>
                </select>
            </div>

        </div>

        <div className="mt-5 text-sm text-gray-500">
            {loadingHistory
                ? "Loading your wellness records..."
                : `${filteredHistory.length} wellness record(s) available in this period`}
        </div>
    </div>

    {/* Summary Cards */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-sm">
            <div className="flex justify-between items-center">
                <div className="bg-blue-50 p-3 rounded-xl">
                    <Droplets className="text-blue-500" />
                </div>
                <TrendingUp className="text-blue-400" size={19} />
            </div>

            <p className="text-sm text-gray-500 mt-4">Average Water</p>

            <h3 className="text-2xl font-bold text-gray-800 mt-1">
                {averageWater === null ? "--" : `${averageWater} ml`}
            </h3>
        </div>

        <div className="bg-white rounded-2xl border border-purple-100 p-5 shadow-sm">
            <div className="bg-purple-50 p-3 rounded-xl w-fit">
                <Moon className="text-purple-500" />
            </div>

            <p className="text-sm text-gray-500 mt-4">Average Sleep</p>

            <h3 className="text-2xl font-bold text-gray-800 mt-1">
                {averageSleep === null ? "--" : `${averageSleep} hrs`}
            </h3>
        </div>

        <div className="bg-white rounded-2xl border border-green-100 p-5 shadow-sm">
            <div className="bg-green-50 p-3 rounded-xl w-fit">
                <Footprints className="text-green-500" />
            </div>

            <p className="text-sm text-gray-500 mt-4">Average Activity</p>

            <h3 className="text-2xl font-bold text-gray-800 mt-1">
                {averageActivity === null ? "--" : `${averageActivity} min`}
            </h3>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-5 shadow-sm">
            <div className="bg-rose-50 p-3 rounded-xl w-fit">
                <Heart className="text-rose-500" />
            </div>

            <p className="text-sm text-gray-500 mt-4">Latest Mood</p>

            <h3 className="text-2xl font-bold text-gray-800 mt-1">
                {latestMood}
            </h3>
        </div>

    </div>

    {/* Wellness Charts */}
    {loadingHistory ? (
        <div className="bg-white rounded-2xl p-8 text-center text-gray-500">
            Loading wellness charts...
        </div>
    ) : filteredHistory.length === 0 ? (
        <div className="bg-white rounded-2xl border border-pink-100 p-8 text-center">
            <Activity size={35} className="mx-auto text-pink-400 mb-3" />
            <h3 className="font-bold text-gray-800">
                No wellness records found
            </h3>
            <p className="text-sm text-gray-500 mt-2">
                Save a daily check-in to start tracking your wellness patterns.
            </p>
        </div>
    ) : (
        <>
            {/* Water Chart */}
            <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-5">
                    <Droplets className="text-blue-500" />
                    <h3 className="font-bold text-gray-800">Water Intake Trend</h3>
                </div>

                <div className="space-y-4">
                    {filteredHistory.map((entry) => (
                        <div key={entry._id || entry.date}>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-500">
                                    {new Date(`${entry.date}T00:00:00`).toLocaleDateString("en-IN", {
                                        day: "numeric",
                                        month: "short"
                                    })}
                                </span>
                                <span className="font-semibold text-gray-700">
                                    {entry.waterMl ?? "--"} ml
                                </span>
                            </div>

                            <div className="h-3 bg-blue-50 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-400 rounded-full"
                                    style={{
                                        width: `${Math.min((Number(entry.waterMl || 0) / maxWater) * 100, 100)}%`
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Sleep and Activity Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                <div className="bg-white rounded-2xl border border-purple-100 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-5">
                        <Moon className="text-purple-500" />
                        <h3 className="font-bold text-gray-800">Sleep Trend</h3>
                    </div>

                    <div className="space-y-4">
                        {filteredHistory.map((entry) => (
                            <div key={entry._id || entry.date}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-500">
                                        {new Date(`${entry.date}T00:00:00`).toLocaleDateString("en-IN", {
                                            day: "numeric",
                                            month: "short"
                                        })}
                                    </span>
                                    <span className="font-semibold text-gray-700">
                                        {entry.sleepHours ?? "--"} hrs
                                    </span>
                                </div>

                                <div className="h-3 bg-purple-50 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-purple-400 rounded-full"
                                        style={{
                                            width: `${Math.min((Number(entry.sleepHours || 0) / maxSleep) * 100, 100)}%`
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-green-100 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-5">
                        <Footprints className="text-green-500" />
                        <h3 className="font-bold text-gray-800">Activity Trend</h3>
                    </div>

                    <div className="space-y-4">
                        {filteredHistory.map((entry) => (
                            <div key={entry._id || entry.date}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-500">
                                        {new Date(`${entry.date}T00:00:00`).toLocaleDateString("en-IN", {
                                            day: "numeric",
                                            month: "short"
                                        })}
                                    </span>
                                    <span className="font-semibold text-gray-700">
                                        {entry.activityMinutes ?? "--"} min
                                    </span>
                                </div>

                                <div className="h-3 bg-green-50 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-green-400 rounded-full"
                                        style={{
                                            width: `${Math.min((Number(entry.activityMinutes || 0) / maxActivity) * 100, 100)}%`
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>

            {/* Mood Tracker */}
            <div className="bg-white rounded-2xl border border-rose-100 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-5">
                    <Heart className="text-rose-500" />
                    <h3 className="font-bold text-gray-800">Mood Overview</h3>
                </div>

                <div className="flex flex-wrap gap-3">
                    {Object.entries(moodCounts).map(([mood, count]) => (
                        <div
                            key={mood}
                            className="bg-rose-50 border border-rose-100 rounded-xl px-5 py-3"
                        >
                            <p className="font-semibold text-gray-800">{mood}</p>
                            <p className="text-sm text-gray-500">
                                Recorded {count} time(s)
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Wellness Insights */}
            <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-2xl border border-pink-100 p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="text-pink-600" />
                    <h3 className="font-bold text-gray-800">Wellness Insights</h3>
                </div>

                <div className="space-y-3 text-sm text-gray-700">

                    <p>
                        <strong>Tracking:</strong> You have recorded {filteredHistory.length} day(s) of wellness data in this period.
                    </p>

                    {averageSleep !== null && (
                        <p>
                            <strong>Sleep:</strong> Your average recorded sleep is {averageSleep} hours.
                        </p>
                    )}

                    {averageWater !== null && (
                        <p>
                            <strong>Hydration:</strong> Your average recorded water intake is {averageWater} ml.
                        </p>
                    )}

                    {averageActivity !== null && (
                        <p>
                            <strong>Activity:</strong> Your average recorded physical activity is {averageActivity} minutes.
                        </p>
                    )}

                    <p>
                        <strong>Mood:</strong> Your most recently recorded mood is {latestMood}.
                    </p>

                    <p className="text-xs text-gray-500">
                        These observations are based on your saved entries and are not a medical assessment.
                    </p>

                </div>
            </div>
        </>
    )}

</div>


                {/* Daily Wellness Form */}
                <form
                    onSubmit={handleSubmit}
                    className="bg-white rounded-3xl shadow-sm border border-pink-100 p-6 md:p-8 space-y-6"
                >

                    <div>
                        <label className="flex items-center gap-2 font-semibold text-gray-700 mb-3">
                            <Droplets className="text-blue-500" />
                            Water Intake (ml)
                        </label>

                        <input
                            type="number"
                            name="waterMl"
                            min="0"
                            placeholder="e.g. 2000"
                            value={formData.waterMl}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400"
                        />
                    </div>

                    <div>
                        <label className="flex items-center gap-2 font-semibold text-gray-700 mb-3">
                            <Moon className="text-purple-500" />
                            Sleep Duration (hours)
                        </label>

                        <input
                            type="number"
                            name="sleepHours"
                            min="0"
                            max="24"
                            step="0.5"
                            placeholder="e.g. 7.5"
                            value={formData.sleepHours}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400"
                        />
                    </div>

                    <div>
                        <label className="flex items-center gap-2 font-semibold text-gray-700 mb-3">
                            <Footprints className="text-green-500" />
                            Physical Activity (minutes)
                        </label>

                        <input
                            type="number"
                            name="activityMinutes"
                            min="0"
                            placeholder="e.g. 30"
                            value={formData.activityMinutes}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400"
                        />
                    </div>

                    <div>
                        <label className="flex items-center gap-2 font-semibold text-gray-700 mb-3">
                            <Heart className="text-rose-500" />
                            How are you feeling today?
                        </label>

                        <select
                            name="mood"
                            value={formData.mood}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400"
                        >
                            <option value="">Select your mood</option>
                            <option value="Happy">Happy</option>
                            <option value="Good">Good</option>
                            <option value="Neutral">Neutral</option>
                            <option value="Low">Low</option>
                            <option value="Stressed">Stressed</option>
                            <option value="Anxious">Anxious</option>
                        </select>
                    </div>

                    <div>
                        <label className="font-semibold text-gray-700 mb-3 block">
                            Additional Notes (optional)
                        </label>

                        <textarea
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            maxLength="1000"
                            rows="4"
                            placeholder="Tell us anything about your day..."
                            className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400 resize-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={saving || loadingEntry || chatLoading}
                        className="w-full bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition"
                    >
                        {saving
                            ? "Saving and reviewing..."
                            : "Save Daily Check-in"}
                    </button>

                </form>

                {/* AI Wellness Conversation */}
                {savedDate && (
                    <div
    ref={aiConversationRef}
    className="mt-8 scroll-mt-6 bg-white rounded-3xl shadow-sm border border-pink-100 p-6 md:p-8"
>

                        <div className="flex items-center gap-3 mb-5">
                            <div className="bg-pink-100 p-3 rounded-full">
                                <Sparkles className="text-pink-600" />
                            </div>

                            <div>
                                <h2 className="text-xl font-bold text-gray-800">
                                    Your Wellness Companion
                                </h2>
                                <p className="text-sm text-gray-500">
                                    Let's understand your daily habits together.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4 max-h-[500px] overflow-y-auto mb-5">

                            {messages.length === 0 && (
                                <div className="text-center text-gray-500 py-6">
                                    <Bot
                                        size={32}
                                        className="mx-auto mb-2 text-pink-500"
                                    />

                                    <p>
                                        Your AI wellness conversation will appear here.
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            sendCoachMessage(
                                                savedDate,
                                                "Please review my latest daily wellness data and ask one relevant question about my wellbeing."
                                            )
                                        }
                                        disabled={chatLoading || saving}
                                        className="mt-4 text-pink-600 font-semibold hover:underline disabled:opacity-50"
                                    >
                                        Start Wellness Conversation
                                    </button>
                                </div>
                            )}

                            {messages.map((message, index) => {
                                const isUser = message.role === "user";
                                const interaction = message.interaction;

                                const displayText =
                                    interaction?.message || message.text;

                                return (
                                    <div
    ref={
        index === messages.length - 1
            ? latestMessageRef
            : null
    }
    key={`${index}-${message.timestamp || index}`}
    className={`flex gap-2 ${
        isUser
            ? "justify-end"
            : "justify-start"
    }`}
>
                                        {!isUser && (
                                            <div className="bg-pink-100 p-2 rounded-full h-fit">
                                                <Bot
                                                    size={18}
                                                    className="text-pink-600"
                                                />
                                            </div>
                                        )}

                                        <div
                                            className={`max-w-[90%] rounded-2xl p-4 whitespace-pre-wrap ${
                                                isUser
                                                    ? "bg-pink-600 text-white"
                                                    : "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            <p>{displayText}</p>

                                            {/* Follow-up Question */}
                                            {!isUser && interaction?.question && (
                                                <div className="mt-4 font-semibold text-gray-800">
                                                    {interaction.question}
                                                </div>
                                            )}

                                            {/* Options for the latest AI question */}
                                            {!isUser &&
                                                interaction?.inputType === "options" &&
                                                interaction?.options?.length > 0 &&
                                                message === latestAssistantMessage && (
                                                    <div className="mt-4 space-y-2">
                                                        {interaction.options.map(
                                                            (option, optionIndex) => (
                                                                <label
                                                                    key={optionIndex}
                                                                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                                                                        selectedOptions.includes(option)
                                                                            ? "border-pink-500 bg-pink-50"
                                                                            : "border-gray-200 bg-white hover:border-pink-300"
                                                                    }`}
                                                                >
                                                                    <input
                                                                        type={
                                                                            interaction.allowMultiple
                                                                                ? "checkbox"
                                                                                : "radio"
                                                                        }
                                                                        name="wellness-option"
                                                                        checked={selectedOptions.includes(option)}
                                                                        onChange={() =>
                                                                            handleOptionChange(option)
                                                                        }
                                                                        disabled={chatLoading || saving}
                                                                        className="accent-pink-600"
                                                                    />

                                                                    <span className="text-sm text-gray-700">
                                                                        {option}
                                                                    </span>
                                                                </label>
                                                            )
                                                        )}
                                                    </div>
                                                )}

                                            {/* Previously selected answers */}
                                            
                                        </div>

                                        {isUser && (
                                            <div className="bg-pink-100 p-2 rounded-full h-fit">
                                                <User
                                                    size={18}
                                                    className="text-pink-600"
                                                />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {chatLoading && (
                                <div className="text-sm text-gray-500 flex items-center gap-2">
                                    <Sparkles
                                        size={16}
                                        className="text-pink-500"
                                    />
                                    Your Wellness Companion is reviewing your data...
                                </div>
                            )}

                        </div>

                        {/* Answer input */}
                        <form
                            onSubmit={handleChatSubmit}
                            className="space-y-3"
                        >
                            <textarea
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder="You can also explain your answer here..."
                                maxLength="2000"
                                rows="2"
                                disabled={chatLoading || saving}
                                className="w-full border border-gray-200 rounded-xl p-3 outline-none focus:border-pink-400 resize-none"
                            />

                            <button
                                type="submit"
                                disabled={
                                    (!chatInput.trim() && selectedOptions.length === 0) ||
                                    chatLoading ||
                                    saving
                                }
                                className="w-full flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition"
                            >
                                <Send size={18} />
                                Submit Answer
                            </button>
                        </form>

                        <p className="text-xs text-gray-400 mt-3">
                            Your companion provides general wellness guidance,
                            not medical diagnosis.
                        </p>

                    </div>
                )}

            </div>
        </div>
    );
}

export default WellnessTracker;
