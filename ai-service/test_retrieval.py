
from dotenv import load_dotenv
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

load_dotenv()

# Load the same embedding model
embeddings = GoogleGenerativeAIEmbeddings(
    model="gemini-embedding-001",
    task_type="RETRIEVAL_QUERY"
)

# Connect to existing ChromaDB
vectorstore = Chroma(
    collection_name="femmely_health",
    embedding_function=embeddings,
    persist_directory="knowledge-base/vectorstore"
)

# Ask a sample health question
query =  "Why do menstrual periods become irregular?"
# Retrieve the 3 most relevant chunks
results = vectorstore.similarity_search(query, k=3)

print("\nUser Question:", query)
print("\nRetrieved Information:\n")

for i, document in enumerate(results, start=1):
    print(f"\n--- Result {i} ---")
    print(document.page_content)
    print("Source:", document.metadata["source"])
    print("Page:", document.metadata["page"])
