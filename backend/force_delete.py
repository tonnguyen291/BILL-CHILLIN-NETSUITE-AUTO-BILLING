from sqlmodel import Session, select
from database import engine
from models import Job, Document, LineItem
import os

def force_delete(job_id: int):
    with Session(engine) as session:
        job = session.get(Job, job_id)
        if not job:
            print(f"Job {job_id} not found.")
            return

        print(f"Deleting Job {job_id} ({job.status})...")
        
        # Delete Document(s)
        statement = select(Document).where(Document.job_id == job_id)
        documents = session.exec(statement).all()
        for doc in documents:
            print(f"  Deleting Document {doc.id}...")
            for item in doc.line_items:
                session.delete(item)
            session.delete(doc)
            
        # Delete Job
        session.delete(job)
        session.commit()
        print("Job deleted from DB.")
        
        # Try deleting file
        if job.filename:
            file_path = os.path.join("uploads", job.filename)
            if os.path.exists(file_path):
                os.remove(file_path)
                print(f"  Deleted file {file_path}")
            else:
                print(f"  File {file_path} not found.")

if __name__ == "__main__":
    force_delete(3)
