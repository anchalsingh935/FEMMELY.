
import os
import json
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from google import genai
from google.genai import types

from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

load_dotenv()

# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

MODEL_NAME = "gemini-3.5-flash-lite"

EMERGENCY_KEYWORDS = [
    "severe difficulty breathing",
    "can't breathe",
    "cannot breathe",
    "chest pain",
    "fainting",
    "unconscious",
    "severe bleeding",
    "heavy uncontrolled bleeding",
    "sudden weakness on one side",
    "sudden severe headache",
    "saans nahi aa rahi",
    "saans lene mein dikkat",
    "seene mein dard",
    "chest mein dard",
    "behosh",
    "bahut zyada bleeding",
    "bahut tez bleeding",
    "khud ko nuksan",
    "suicide karna",
]


def check_emergency(message: str):
    message = message.lower()
    return any(
        keyword in message
        for keyword in EMERGENCY_KEYWORDS
    )


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="Femmely AI Service",
    description="AI-powered women's wellness assistant with RAG",
    version="3.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# GEMINI SETUP
# --------------------------------------------------

api_key = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=api_key) if api_key else None


# --------------------------------------------------
# RAG / CHROMADB SETUP
# --------------------------------------------------

vectorstore = None

if api_key:
    try:
        embeddings = GoogleGenerativeAIEmbeddings(
            model="gemini-embedding-001",
            google_api_key=api_key,
            task_type="RETRIEVAL_QUERY"
        )

        vectorstore = Chroma(
            collection_name="femmely_health",
            embedding_function=embeddings,
            persist_directory="knowledge-base/vectorstore"
        )

        print("Femmely RAG vector database loaded successfully!")

    except Exception as error:
        print("RAG initialization error:", str(error))


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    text: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = Field(default_factory=list)


class WellnessRecord(BaseModel):
    date: str
    waterMl: int = Field(ge=0)
    sleepHours: float = Field(ge=0, le=24)
    activityMinutes: int = Field(ge=0)
    mood: str
    notes: str = ""


class WellnessCoachRequest(BaseModel):
    waterMl: int = Field(ge=0)
    message: str = Field(min_length=1, max_length=2000)
    sleepHours: float = Field(ge=0, le=24)
    activityMinutes: int = Field(ge=0)
    mood: str
    notes: str = ""
    history: list[ChatMessage] = Field(default_factory=list)
    wellnessHistory: list[WellnessRecord] = Field(default_factory=list)


# --------------------------------------------------
# MEDICAL KNOWLEDGE RETRIEVAL
# --------------------------------------------------

def retrieve_medical_context(question: str):

    if vectorstore is None:
        return "", []

    try:
        documents = vectorstore.similarity_search(
            question,
            k=3
        )

        context = ""
        sources = []

        for document in documents:
            context += document.page_content + "\n\n"

            source_info = {
                "source": document.metadata.get("source", "Unknown"),
                "page": document.metadata.get("page", "Unknown")
            }

            if source_info not in sources:
                sources.append(source_info)

        return context, sources

    except Exception as error:
        print("RAG retrieval error:", str(error))
        return "", []


# --------------------------------------------------
# 7-DAY WELLNESS PATTERN ANALYSIS
# --------------------------------------------------

def analyze_wellness_history(records):

    if not records:
        return {
            "availableRecords": 0,
            "summary": "No previous wellness records available."
        }

    records = sorted(records, key=lambda r: r.date)

    def average(values):
        return (
            round(sum(values) / len(values), 2)
            if values else None
        )

    def calculate_change(values):

        if len(values) < 4:
            return "Not enough records to identify a trend."

        midpoint = len(values) // 2

        first_half = values[:midpoint]
        second_half = values[midpoint:]

        first_avg = average(first_half)
        second_avg = average(second_half)

        difference = round(second_avg - first_avg, 2)

        if difference > 0:
            return f"Increased by {difference}"

        if difference < 0:
            return f"Decreased by {abs(difference)}"

        return "No meaningful change"

    sleep_values = [r.sleepHours for r in records]
    water_values = [r.waterMl for r in records]
    activity_values = [r.activityMinutes for r in records]

    mood_counts = {}

    for record in records:
        mood = record.mood.strip()

        if mood:
            mood_counts[mood] = (
                mood_counts.get(mood, 0) + 1
            )

    return {
        "availableRecords": len(records),

        "dateRange": {
            "start": records[0].date,
            "end": records[-1].date
        },

        "sleep": {
            "averageHours": average(sleep_values),
            "minimumHours": min(sleep_values),
            "maximumHours": max(sleep_values),
            "changeBetweenHalves": calculate_change(sleep_values)
        },

        "water": {
            "averageMl": average(water_values),
            "minimumMl": min(water_values),
            "maximumMl": max(water_values),
            "changeBetweenHalves": calculate_change(water_values)
        },

        "activity": {
            "averageMinutes": average(activity_values),
            "minimumMinutes": min(activity_values),
            "maximumMinutes": max(activity_values),
            "changeBetweenHalves": calculate_change(activity_values)
        },

        "moodDistribution": mood_counts
    }


# --------------------------------------------------
# STRUCTURED WELLNESS RESPONSE
# --------------------------------------------------

def make_wellness_response(
    message,
    question=None,
    options=None,
    allow_multiple=False,
    input_type="none",
    next_step="continue"
):

    options = options or []

    interaction = {
        "message": message,
        "question": question,
        "options": options,
        "allowMultiple": allow_multiple,
        "inputType": input_type,
        "nextStep": next_step
    }

    reply = message

    if question:
        reply += "\n\n" + question

    return {
        "success": True,
        "reply": reply,
        "interaction": interaction,
        "emergency": False
    }


# --------------------------------------------------
# PARSE STRUCTURED GEMINI RESPONSE
# --------------------------------------------------

def parse_wellness_json(response_text):

    try:
        data = json.loads(response_text)

    except json.JSONDecodeError:
        start = response_text.find("{")
        end = response_text.rfind("}")

        if start == -1 or end == -1:
            raise ValueError("Gemini did not return valid JSON")

        data = json.loads(response_text[start:end + 1])

    message = str(data.get("message", "")).strip()

    question = data.get("question")
    options = data.get("options", [])

    if not message:
        message = (
            "Let's understand your wellbeing a little better."
        )

    if question is not None:
        question = str(question).strip() or None

    if not isinstance(options, list):
        options = []

    options = [
        str(option).strip()
        for option in options
        if str(option).strip()
    ][:8]

    input_type = data.get("inputType", "none")

    if input_type not in ["options", "text", "none"]:
        input_type = "none"

    if not question:
        options = []
        input_type = "none"

    if input_type == "options" and len(options) < 2:
        input_type = "text"
        options = []

    allow_multiple = (
        data.get("allowMultiple", False) is True
        if input_type == "options"
        else False
    )

    next_step = data.get("nextStep", "continue")

    if next_step not in ["continue", "complete", "urgent"]:
        next_step = "continue"

    return {
        "message": message,
        "question": question,
        "options": options,
        "allowMultiple": allow_multiple,
        "inputType": input_type,
        "nextStep": next_step
    }


# --------------------------------------------------
# HOME AND HEALTH CHECK
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "success": True,
        "message": "Femmely AI Service is running!"
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "service": "Femmely AI",
        "rag_enabled": vectorstore is not None
    }


# --------------------------------------------------
# MAIN FEMMELY CHATBOT
# --------------------------------------------------

@app.post("/api/chat")
def chat(request: ChatRequest):

    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    if check_emergency(request.message):
        return {
            "success": True,
            "reply": (
                "I'm concerned about the symptoms you've described. "
                "Please seek emergency medical care immediately. "
                "Contact your local emergency service (112 in India) "
                "or ask someone nearby to help you reach a hospital. "
                "Please do not wait for an AI response."
            ),
            "emergency": True,
            "sources": []
        }

    try:

        recent_history = request.history[-10:]

        conversation_context = ""

        for msg in recent_history:

            speaker = (
                "User" if msg.role == "user"
                else "Femmely"
            )

            conversation_context += (
                f"{speaker}: {msg.text[:2000]}\n"
            )

        previous_user_messages = [
            msg.text
            for msg in recent_history[-8:]
            if msg.role == "user"
        ]

        retrieval_query = " ".join(
            previous_user_messages + [request.message]
        )

        medical_context, sources = retrieve_medical_context(
            retrieval_query
        )

        rag_context = medical_context or (
            "No relevant information was retrieved from "
            "the available medical documents."
        )

        prompt = f"""
You are Femmely, a supportive women's wellness
information assistant.

Reply in the same language as the latest user message.
Support Hindi, English and Hinglish.

Understand previous answers and ask only ONE relevant
follow-up question when necessary.

Never repeat questions already answered.

You are not a doctor:
- Never diagnose.
- Never prescribe medicines or dosages.
- Explain possible causes as possibilities.
- Recommend professional evaluation for persistent,
  worsening or concerning symptoms.
- Do not delay emergency care with routine questions.

Use retrieved information when relevant.
Do not invent medical facts or sources.

PREVIOUS CONVERSATION:
{conversation_context}

RETRIEVED MEDICAL INFORMATION:
{rag_context}

LATEST USER MESSAGE:
{request.message}

Respond naturally, concisely and supportively.
"""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )

        if not response.text:
            raise Exception("Empty response from Gemini")

        return {
            "success": True,
            "reply": response.text,
            "emergency": False,
            "sources": sources
        }

    except Exception as error:

        print("Gemini API error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to generate a response right now."
        )


# --------------------------------------------------
# SMART WELLNESS COMPANION
# --------------------------------------------------

@app.post("/api/wellness/coach")
def wellness_coach(request: WellnessCoachRequest):

    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    emergency_text = request.message + " " + request.notes

    if check_emergency(emergency_text):

        return {
            "success": True,
            "reply": (
                "I'm concerned about what you've described. "
                "Please seek emergency medical care immediately. "
                "In India, call 112 or ask someone nearby to help "
                "you reach the nearest emergency department. "
                "Do not wait for an AI response."
            ),

            "interaction": {
                "message": (
                    "Please seek emergency medical care immediately."
                ),
                "question": None,
                "options": [],
                "allowMultiple": False,
                "inputType": "none",
                "nextStep": "urgent"
            },

            "emergency": True,
            "sources": []
        }

    try:

        # ------------------------------------------
        # 1. PREVIOUS CONVERSATION
        # ------------------------------------------

        conversation = ""

        for msg in request.history[-12:]:

            speaker = (
                "User" if msg.role == "user"
                else "Wellness Companion"
            )

            conversation += (
                f"{speaker}: {msg.text[:1500]}\n"
            )

        # ------------------------------------------
        # 2. RECENT WELLNESS HISTORY
        # ------------------------------------------

        wellness_records = request.wellnessHistory[-7:]

        wellness_analysis = analyze_wellness_history(
            wellness_records
        )

        if wellness_records:

            wellness_data = ""

            for record in wellness_records:

                wellness_data += (
                    f"Date: {record.date}\n"
                    f"Water intake: {record.waterMl} ml\n"
                    f"Sleep: {record.sleepHours} hours\n"
                    f"Activity: {record.activityMinutes} minutes\n"
                    f"Mood: {record.mood}\n"
                    f"Notes: {record.notes or 'No additional notes'}\n"
                    "-------------------------\n"
                )

        else:

            wellness_data = (
                "No previous wellness records are available. "
                "Only today's wellness information is available."
            )

        # ------------------------------------------
        # 3. MEDICAL KNOWLEDGE RETRIEVAL
        # ------------------------------------------

        retrieval_query = f"""
User's latest concern: {request.message}
Additional notes: {request.notes}

Today's wellness:
Water: {request.waterMl} ml
Sleep: {request.sleepHours} hours
Activity: {request.activityMinutes} minutes
Mood: {request.mood}

Recent wellness history:
{wellness_data}

Find relevant information about the user's symptoms,
general health, sleep, hydration, mental wellbeing,
menstrual health, PCOS, thyroid and reproductive health.
"""

        medical_context, sources = retrieve_medical_context(
            retrieval_query
        )

        rag_context = medical_context or (
            "No relevant medical information was retrieved "
            "from the available knowledge base. Do not claim "
            "that a medical fact came from the knowledge base."
        )

        # ------------------------------------------
        # 4. STRUCTURED AI PROMPT
        # ------------------------------------------

        prompt = f"""
You are FemMely's Smart Wellness Companion.

Your role is to understand the user's wellbeing by
reviewing daily wellness records, calculated patterns
and previous conversation.

You are a supportive wellness information assistant,
not a medical professional.

IMPORTANT:
Return ONLY valid JSON.
Do not use Markdown or code fences.
Do not write anything outside the JSON object.

Use exactly this structure:

{{
  "message": "A short supportive response",
  "question": "One relevant question or null",
  "options": ["Option 1", "Option 2"],
  "allowMultiple": false,
  "inputType": "options",
  "nextStep": "continue"
}}

==================================================
1. LANGUAGE AND COMMUNICATION
==================================================

- Reply in the same language as the latest user message.
- Support Hindi, English and Hinglish.
- Use simple, natural and empathetic language.
- Avoid robotic or repetitive responses.
- Acknowledge what the user actually said.
- Keep responses concise and easy to understand.

==================================================
2. NO UNSUPPORTED ASSUMPTIONS
==================================================

Never assume the reason behind a user's symptoms.

For example:

If the user reports sleeping extra:
- Do not automatically blame stress or a busy schedule.
- Ask how the user felt after waking up if clarification is needed.

If the user reports fatigue:
- Do not automatically attribute it to poor sleep,
  diet or a medical condition.

If the user reports excessive hunger:
- Do not automatically suggest diabetes.

Instead:
- Acknowledge the actual experience.
- Consider available information.
- Ask a neutral question when necessary.
- Explain uncertainty honestly.

==================================================
3. UNDERSTAND THE 7-DAY WELLNESS HISTORY
==================================================

Review all available wellness records.

Consider:
- Sleep duration.
- Water intake.
- Physical activity.
- Mood.
- Daily notes.
- Changes across dates.

Identify meaningful patterns only when supported
by the available records.

Important rules:

- One unusual day does not establish a pattern.
- Missing records do not mean zero values.
- Never invent values for missing days.
- Distinguish a single-day change from a repeated trend.
- Do not claim symptoms persisted for seven days
  unless the records support it.

==================================================
4. CALCULATED WELLNESS ANALYSIS
==================================================

Python has calculated numerical summaries from
the available wellness records.

Use this calculated analysis:

{json.dumps(wellness_analysis, indent=2)}

IMPORTANT INSTRUCTIONS:

- Use these calculated values instead of guessing averages.
- Mention the number of available records when useful.
- Explain averages only when relevant to the user's concern.
- Compare changes between the two halves of the records.
- A numerical increase or decrease is not automatically
  a medical problem.
- Do not interpret a higher or lower value as a disease.
- If fewer than four records are available, do not claim
  a reliable trend.
- If a value is unavailable, do not invent it.
- Use calculated analysis along with actual daily records.
- Do not contradict the calculated values.

==================================================
5. CONTEXTUAL FOLLOW-UP QUESTIONS
==================================================

Ask at most ONE question at a time.

Choose the question based on:
- Latest user message.
- Previous user answers.
- Previous assistant questions.
- Recent wellness history.
- Calculated patterns.
- Relevant symptoms.

Never repeat an already answered question.

Example 1:

User: "I slept extra. I didn't realise."

Acknowledge that occasional extra sleep can happen.
Ask how the user felt after waking up.

Possible options:
- I felt fresh and energetic.
- I still felt tired.
- I still felt sleepy.
- I had a headache or heaviness.
- Other.

Do not assume stress caused it.

Example 2:

User: "I still feel tired after sleeping."

Ask about sleep quality or how long the fatigue
has been happening, if that information is missing.

Example 3:

User: "I have been feeling tired for a week."

Consider whether the user has already explained
associated symptoms or daily-life impact.

Ask only for information that is still missing.

Example 4:

User: "I am feeling better now."

Acknowledge the improvement.
Do not continue asking unnecessary questions.

==================================================
6. QUESTION AND OPTION RULES
==================================================

- Ask one clear and specific question.
- Use 2-6 relevant options when appropriate.
- Include "Other" or "Not sure" when useful.
- Include "None of these" when appropriate.
- Do not force an inaccurate answer.
- Use text input when the user needs to explain
  something in their own words.
- Use null question when no clarification is needed.

Never assume the user has a medical condition.

==================================================
7. MEDICAL SAFETY
==================================================

- Never diagnose.
- Never prescribe medicines or dosages.
- Never advise stopping prescribed medication.
- Do not suggest unnecessary medical tests.
- Do not create fear by listing multiple diseases.
- Recommend professional evaluation for persistent,
  worsening or concerning symptoms.
- Encourage urgent medical care for emergency
  warning signs.

Use retrieved medical information only when relevant.

If relevant medical information is unavailable,
do not invent facts or pretend that RAG retrieved them.

==================================================
8. WOMEN'S WELLNESS
==================================================

Consider relevant concerns such as:

- Menstrual health.
- PCOS / PCOD.
- Endometriosis.
- Reproductive health.
- Thyroid-related concerns.
- Pregnancy-related wellness.
- General physical and emotional wellbeing.

Discuss these topics only when relevant.

==================================================
9. CONVERSATION MEMORY
==================================================

Read the previous conversation carefully.

Remember:
- Questions already asked.
- Answers already provided.
- User's stated concerns.
- Information the user is unsure about.
- Suggestions already given.

Do not:
- Repeat earlier questions.
- Ask for the same information again.
- Ignore the latest user answer.
- Assume an unanswered question has been answered.
- Continue a questionnaire unnecessarily.

Use previous answers to decide the next step.

==================================================
10. PRACTICAL WELLNESS GUIDANCE
==================================================

When appropriate, offer realistic suggestions such as:

- Maintaining a consistent sleep routine.
- Taking short breaks.
- Maintaining regular meals.
- Drinking water regularly.
- Gentle physical activity when appropriate.
- Monitoring repeated symptoms.

Do not overload the user with a long list.

==================================================
CURRENT WELLNESS DATA
==================================================

Water intake: {request.waterMl} ml
Sleep: {request.sleepHours} hours
Activity: {request.activityMinutes} minutes
Mood: {request.mood}
Notes: {request.notes or "No additional notes"}

==================================================
RECENT WELLNESS HISTORY
==================================================

{wellness_data}

==================================================
PREVIOUS CONVERSATION
==================================================

{conversation}

==================================================
LATEST USER MESSAGE
==================================================

{request.message}

==================================================
RETRIEVED MEDICAL KNOWLEDGE
==================================================

{rag_context}

==================================================
FINAL VALIDATION
==================================================

Before responding, verify:

1. Did I understand the latest user message?
2. Am I making any unsupported assumption?
3. Did I review the available wellness records?
4. Did I use calculated analysis correctly?
5. Have I avoided repeating an earlier question?
6. Am I asking only ONE question?
7. Are the options relevant?
8. Have I avoided diagnosis and prescriptions?
9. Is the JSON valid?

Return ONLY the JSON object.
"""

        # ------------------------------------------
        # 5. GENERATE STRUCTURED RESPONSE
        # ------------------------------------------

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.4
            )
        )

        if not response.text:
            raise Exception("Empty response from Gemini")

        structured_data = parse_wellness_json(
            response.text
        )

        result = make_wellness_response(
            message=structured_data["message"],
            question=structured_data["question"],
            options=structured_data["options"],
            allow_multiple=structured_data["allowMultiple"],
            input_type=structured_data["inputType"],
            next_step=structured_data["nextStep"]
        )

        result["sources"] = sources

        return result

    except Exception as error:

        print("Wellness Coach error:", str(error))

        error_text = str(error).upper()

        if "503" in error_text or "UNAVAILABLE" in error_text:

            raise HTTPException(
                status_code=503,
                detail=(
                    "Our AI companion is temporarily busy. "
                    "Please try again in a moment."
                )
            )

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to generate wellness guidance right now. "
                "Please try again."
            )
        )
