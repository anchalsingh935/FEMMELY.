
import { useEffect, useState } from "react";
import {
    ArrowLeft,
    Droplets,
    Moon,
    Footprints,
    Heart,
    Sparkles,
    Send,
    Bot,
    User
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
                    <div className="mt-8 bg-white rounded-3xl shadow-sm border border-pink-100 p-6 md:p-8">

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
                                            {isUser &&
                                                message.selectedOptions?.length > 0 && (
                                                    <div className="mt-2 text-sm">
                                                        {message.selectedOptions.join(", ")}
                                                    </div>
                                                )}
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
