from sqlmodel import Session, text
from database import engine

def check_schema():
    with Session(engine) as session:
        try:
            result = session.exec(text("PRAGMA table_info(document)")).all()
            found = False
            for row in result:
                # row is (cid, name, type, notnull, dflt_value, pk)
                print(f"Column: {row[1]} ({row[2]})")
                if row[1] == 'patient_name':
                    found = True
            
            if found:
                print("\nSUCCESS: 'patient_name' column exists.")
            else:
                print("\nFAILURE: 'patient_name' column MISSING.")
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    check_schema()
