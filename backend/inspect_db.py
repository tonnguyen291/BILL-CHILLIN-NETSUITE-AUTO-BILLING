from sqlmodel import Session, select
from database import engine
from models import Job

def list_jobs():
    with Session(engine) as session:
        jobs = session.exec(select(Job)).all()
        print(f"Found {len(jobs)} jobs:")
        for job in jobs:
            print(f"ID: {job.id}, Status: {job.status}, File: {job.filename}")

if __name__ == "__main__":
    list_jobs()
