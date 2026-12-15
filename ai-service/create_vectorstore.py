
import time
import uuid
from dotenv import load_dotenv

from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

from load_documents import chunks

load_dotenv()

# Embedding model
embeddings = GoogleGenerativeAIEmbeddings(
    model="gemini-embedding-001",
    task_type="RETRIEVAL_DOCUMENT"
)

VECTORSTORE_DIR = "knowledge-base/vectorstore"
COLLECTION_NAME = "femmely_health"

texts = [chunk["text"] for chunk in chunks]

metadatas = [
    {
        "source": chunk["source"],
        "page": chunk["page"]
    }
    for chunk in chunks
]

# Connect to existing vector database
vectorstore = Chroma(
    collection_name=COLLECTION_NAME,
    embedding_function=embeddings,
    persist_directory=VECTORSTORE_DIR
)

# Generate embeddings in smaller batches
batch_size = 15
all_embeddings = []

print("\nStarting embedding generation...")

for start in range(0, len(texts), batch_size):
    end = min(start + batch_size, len(texts))

    batch_texts = texts[start:end]

    print(f"Processing chunks {start + 1} to {end}...")

    batch_embeddings = embeddings.embed_documents(batch_texts)

    all_embeddings.extend(batch_embeddings)

    print(f"Completed {end}/{len(texts)} chunks")

    # Wait between batches to control API usage
    if end < len(texts):
        print("Waiting 12 seconds...")
        time.sleep(12)

print("\nAll embeddings generated successfully!")

# Only now replace the old vector database records
collection = vectorstore._collection

existing_ids = collection.get()["ids"]

if existing_ids:
    collection.delete(ids=existing_ids)

# Store the new embeddings
new_ids = [str(uuid.uuid4()) for _ in texts]

collection.add(
    ids=new_ids,
    embeddings=all_embeddings,
    documents=texts,
    metadatas=metadatas
)

print("\nVector database updated successfully!")
print("Total documents stored:", collection.count())
print("PDF sources:", set(meta["source"] for meta in metadatas))
