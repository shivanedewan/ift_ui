
#pip install fastapi uvicorn tinydb pydantic

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from tinydb import TinyDB, Query, operations
from typing import Optional
from datetime import datetime
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Enable CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize a simple file-based database
db = TinyDB('dataset_db.json')
counters_table = db.table('counters')
entries_table = db.table('entries')

# --- Pydantic Models ---

# 1. What we expect from the Frontend
class ClientInput(BaseModel):
    branch: str
    task_type: str
    user_question: str
    assistant_markdown_answer: str

# --- Helper Functions ---

def generate_id(branch_code: str) -> str:
    """
    Generates an ID like BRXX-000001.
    It looks up the counter for the branch and increments it.
    """
    CounterQuery = Query()
    
    # Check if branch counter exists
    result = counters_table.search(CounterQuery.branch == branch_code)
    
    if not result:
        # Create new counter for this branch
        counters_table.insert({'branch': branch_code, 'seq': 1})
        seq = 1
    else:
        # Increment existing counter
        # We need to update the specific document based on branch
        # TinyDB update is a bit tricky, doing a read-modify-write here for simplicity
        doc_id = result[0].doc_id
        seq = result[0]['seq'] + 1
        counters_table.update({'seq': seq}, doc_ids=[doc_id])

    # Format: BRXX-000001
    return f"{branch_code}-{str(seq).zfill(6)}"

# --- API Endpoints ---

@app.post("/collect")
async def collect_data(data: ClientInput):
    try:
        # 1. Generate the canonical ID
        new_id = generate_id(data.branch)

        # 2. Construct the Canonical JSON (The complex structure)
        canonical_entry = {
            "id": new_id,
            "messages": [
                {
                    "role": "developer",
                    "content": "Write in our company tone. Answer in Markdown. Use headings and bullet points when helpful. If you are unsure, say you don't know."
                },
                {
                    "role": "user",
                    "content": data.user_question
                },
                {
                    "role": "assistant",
                    "content": data.assistant_markdown_answer
                }
            ],
            "metadata": {
                "task_type": data.task_type,
                "branch": data.branch,
                "domain": "training",
                "language": "en",
                "format": "markdown",
                "collected_at": datetime.now().isoformat()
            }
        }

        # 3. Store in the database
        entries_table.insert(canonical_entry)

        return {"status": "success", "id": new_id, "data": canonical_entry}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)