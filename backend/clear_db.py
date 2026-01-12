from sqlmodel import Session, select
from database import engine
from models import Job, Document, LineItem
import os
import shutil

def clear_all():
    with Session(engine) as session:
        # Delete Line Items
        print("Deleting Line Items...")
        session.exec("DELETE FROM lineitem")
        
        # Delete Documents
        print("Deleting Documents...")
        session.exec("DELETE FROM document")
        
        # Delete Jobs
        print("Deleting Jobs...")
        session.exec("DELETE FROM job")
        
        session.commit()
        print("Database cleared.")

    # Clear uploads folder
    folder = "uploads"
    if os.path.exists(folder):
        print("Clearing uploads folder...")
        for filename in os.listdir(folder):
            file_path = os.path.join(folder, filename)
            try:
                if os.path.isfile(file_path) or os.path.islink(file_path):
                    os.unlink(file_path)
                elif os.path.isdir(file_path):
                    shutil.rmtree(file_path)
            except Exception as e:
                print(f"Failed to delete {file_path}. Reason: {e}")

if __name__ == "__main__":
    clear_all()
