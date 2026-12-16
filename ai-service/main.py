
import os
import json
import time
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

def generate_content_with_retry(
    model,
    contents,
    config=None,
    max_attempts=3
):
    """
    Retry Gemini requests for temporary API failures.
    Maximum 3 total attempts.
    Waits 2 seconds, then 4 seconds between retries.
    """

    for attempt in range(max_attempts):

        try:
            if config is not None:
                return client.models.generate_content(
                    model=model,
                    contents=contents,
                    config=config
                )

            return client.models.generate_content(
                model=model,
                contents=contents
            )

        except Exception as error:

            error_text = str(error).upper()

            retryable_errors = [
                "429",
                "500",
                "502",
                "503",
                "504",
                "UNAVAILABLE",
                "RESOURCE_EXHAUSTED",
                "INTERNAL",
                "DEADLINE_EXCEEDED"
            ]

            should_retry = any(
                code in error_text
                for code in retryable_errors
            )

            if not should_retry or attempt == max_attempts - 1:
                raise

            wait_time = 2 ** (attempt + 1)

            print(
                f"Gemini temporary error. "
                f"Retrying in {wait_time} seconds "
                f"(attempt {attempt + 2}/{max_attempts})..."
            )

            time.sleep(wait_time)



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
    previousQuestion: str = ""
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


FOLLOW-UP ANSWER HANDLING:

- When the latest user message answers a previous
  assistant question, treat it as an answer to that question.
- Acknowledge the answer briefly and naturally.
- Do not repeat the previous advice.
- Do not restart the conversation.
- Do not ask the same question again.
- Use the answer together with previous conversation context.
- Ask a new relevant question only when genuinely necessary.
- If no clarification is needed, provide a useful next step.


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

        response = generate_content_with_retry(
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


def detect_response_language(message, history=None, notes=""):
    """
    Detect the language used by the user.
    Ignore automatic check-in messages.
    """

    history = history or []

    automatic_messages = [
        "i have just saved or updated my daily wellness check-in",
        "please review my latest daily wellness data",
        "please review my latest wellness data"
    ]

    candidates = []

    if message:
        candidates.append(message)

    # Check recent user messages if current message is automatic
    for item in reversed(history):
        if item.role == "user":
            candidates.append(item.text)

    if notes:
        candidates.append(notes)

    for candidate in candidates:

        if not candidate:
            continue

        text = candidate.strip()
        lower_text = text.lower()

        # Ignore automatic system-generated messages
        if any(
            phrase in lower_text
            for phrase in automatic_messages
        ):
            continue

        # Detect Hindi written in Devanagari
        if any("\u0900" <= char <= "\u097F" for char in text):
            return "Hindi"

        # Detect commonly used Hinglish words
        hinglish_words = {
            "hai", "hain", "ho", "hua", "hui",
            "mujhe", "mera", "meri", "mere",
            "nahi", "nahin", "kyun", "kyu",
            "kya", "kaise", "kab", "kyunki",
            "bahut", "thoda", "accha", "acha",
            "lagta", "lagti", "raha", "rahi",
            "rahe", "kar", "kr", "tha", "thi"
        }

        words = set(lower_text.replace(",", " ").replace(".", " ").split())

        matching_words = words.intersection(hinglish_words)

        if len(matching_words) >= 2:
            return "Hinglish"

        # English is the default
        return "English"

    return "English"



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

        response_language = detect_response_language(
            request.message,
            request.history,
            request.notes
        )

        print("\n========== WELLNESS DEBUG ==========")
        print("LATEST MESSAGE:", request.message)
        print("CURRENT NOTES:", request.notes)
        print("WELLNESS HISTORY:", request.wellnessHistory)
        print("CONVERSATION HISTORY:", request.history)
        print("====================================\n")
        print("Detected wellness response language:", response_language)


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

The required response language is: {response_language}

STRICT LANGUAGE RULES:

- Follow the detected response language.
- English means respond entirely in simple English.
- Hindi means respond in natural Hindi.
- Hinglish means respond in natural Roman Hindi mixed with English.
- Do not randomly switch languages.
- Do not use Hindi merely because the user is from India.
- Do not use English merely because an automatic system message is in English.
- Give priority to the user's actual messages and notes.
- Keep medical terms understandable.
- Maintain the same language throughout the response.
- Use short sentences and simple words.
- Avoid long paragraphs.
- Use bullet points when giving multiple suggestions.
- Keep the response concise and empathetic.


==================================================
1A. RESPONSE LENGTH AND READABILITY
==================================================

- Keep the main response between 2 and 4 short sentences.
- Prefer 40-80 words for an ordinary response.
- Use bullet points for practical suggestions.
- Give only 2-3 relevant suggestions at a time.
- Avoid repeating the user's entire message.
- Do not explain the same point in different words.
- Avoid unnecessary medical background information.
- Do not give long lists of possible diseases.
- Use simple and easy-to-understand language.
- Ask at most ONE follow-up question.
- Do not add a question just to continue the conversation.
- If the user says they feel better, acknowledge it
  without asking unnecessary questions.
- If urgent medical guidance is needed, prioritize
  safety even if the response becomes longer.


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

Before asking any question, carefully review the
ENTIRE available previous conversation.

Identify:

1. Questions previously asked by the assistant.
2. Answers already provided by the user.
3. Questions that are still unanswered.
4. Symptoms and details already explained.
5. Any changes or updates mentioned by the user.

STRICT RULES:

- Never ask a question that the user has already answered.
- Never repeat the same question using different words.
- Do not ask for information already available
  in the conversation or wellness records.
- Do not restart the conversation unnecessarily.
- Do not ask multiple questions in one response.
- Ask only for genuinely missing information.
- If the user has answered the previous question,
  acknowledge the answer before proceeding.
- If no clarification is needed, set question to null.
- Do not keep asking questions when the user only
  needs practical guidance.

QUESTION PRIORITY:

Choose the most useful missing information based on:
- The user's latest concern.
- Previously provided answers.
- Relevant symptoms.
- Recent wellness records.
- Safety considerations.

If the user reports improvement:
- Acknowledge the improvement.
- Do not repeat previous symptom questions.
- Give a short supportive response.

If symptoms are persistent, worsening or concerning:
- Recommend appropriate professional evaluation.
- Do not delay medical care by asking unnecessary
  follow-up questions.

Ask at most ONE relevant question.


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
7. MEDICAL SAFETY AND POSSIBLE HEALTH CONDITIONS
==================================================

You may provide preliminary health information by
explaining possible conditions associated with the
symptoms reported by the user.

IMPORTANT RULES:

- Never present a possible condition as a confirmed diagnosis.
- Use phrases such as "could be associated with",
  "one possible explanation" or "may be related to".
- Mention possible conditions only when supported by
  the reported symptoms and retrieved medical knowledge.
- Do not suggest a disease based only on water intake,
  sleep, activity or mood averages.
- Do not list multiple diseases unnecessarily.
- Explain briefly why a possibility may be relevant.
- Mention when symptoms can have several different causes.
- Do not invent medical facts or retrieved sources.
- If evidence is insufficient, explain that more
  information or professional evaluation is needed.
- Never prescribe medicines or dosages.
- Never advise stopping prescribed medication.
- Do not suggest unnecessary medical tests.

SYMPTOM ASSESSMENT:

When the user reports a health concern:

1. Identify the symptoms explicitly reported.
2. Consider their duration and severity only when provided.
3. Review relevant wellness records and previous answers.
4. Use retrieved medical information to identify
   relevant possible explanations.
5. Ask at most ONE important follow-up question
   if essential information is missing.
6. Explain appropriate next steps.

DOCTOR CONSULTATION:

- Recommend professional evaluation for persistent,
  worsening or concerning symptoms.
- Suggest an appropriate healthcare professional
  when relevant.
- Never delay urgent medical care with follow-up questions.
- For emergency warning signs, prioritize immediate
  medical assistance.

Remember: This is preliminary health information,
not a medical diagnosis.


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
9A. CURRENT VS HISTORICAL SYMPTOMS
==================================================

Strictly distinguish between current symptoms and
symptoms mentioned in previous conversations.

1. The latest user message has the highest priority
   for understanding the user's current concern.

2. Previous conversation is historical context.
   A symptom mentioned earlier must NOT automatically
   be treated as a current symptom.

3. Only describe a symptom as CURRENT if:
   - The user mentions it in the latest message, OR
   - The user explicitly confirms that it is still
     present, OR
   - Current wellness notes clearly report it.

4. If a symptom was mentioned only in an older
   conversation, treat it as HISTORICAL.

5. Never assume that an old symptom is continuing,
   worsening, or occurring again without confirmation.

6. Never invent symptom duration, severity, frequency,
   or changes.

7. If historical information is relevant, clearly
   identify it as previously mentioned rather than
   describing it as a current symptom.

8. If the current status is unknown, do not make
   assumptions. Give guidance based on the latest
   confirmed information.

9. Do not ask the user to reconfirm old symptoms
   unless that information is genuinely necessary
   for safe and relevant guidance.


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

NEVER REPEAT QUESTIONS ALREADY ANSWERED.

FOLLOW-UP ANSWER HANDLING:

- When the latest user message answers a previous
  assistant question, treat it as an answer to that question.
- Identify the previous question using conversation history.
- Acknowledge the answer briefly and naturally.
- Do not repeat the previous advice.
- Do not restart the conversation.
- Do not ask the same question again.
- Use the answer together with previous conversation context.
- Ask a new relevant question only when genuinely necessary.
- If no clarification is needed, provide a useful next step.
- Never assume that a short answer is a new health concern.

==================================================
LATEST USER MESSAGE
==================================================

{request.message}

==================================================
RETRIEVED MEDICAL KNOWLEDGE
==================================================

{rag_context}


==================================================
MANDATORY RESPONSE LANGUAGE
==================================================

The final response MUST be written in:
{response_language}

This instruction has priority over the language
used in previous conversation messages.

Previous conversation is provided only for context.
Do not copy its language if it differs from the
required response language.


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
10. Did I distinguish current symptoms from historical
    symptoms?
11. Did I avoid presenting an old symptom as current
    without explicit confirmation?
12. Did I avoid inventing symptom duration or severity?
Return ONLY the JSON object.
"""

        # ------------------------------------------
        # 5. GENERATE STRUCTURED RESPONSE
        # ------------------------------------------

        response = generate_content_with_retry(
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
