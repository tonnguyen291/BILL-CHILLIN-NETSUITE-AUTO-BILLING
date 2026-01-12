from sqlmodel import Session, text
from database import engine

def migrate():
    with Session(engine) as session:
        try:
            print("Adding patient_name column to document table...")
            session.exec(text("ALTER TABLE document ADD COLUMN patient_name VARCHAR"))
            session.commit()
            print("Migration successful.")
        except Exception as e:
            print(f"Migration failed (maybe column exists?): {e}")

if __name__ == "__main__":
    migrate()
