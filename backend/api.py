from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException, Depends
from fastapi.responses import FileResponse
from sqlmodel import Session, select, desc
import shutil
import os
import csv
import io
from datetime import datetime
from typing import List

from models import Job, Document, LineItem
from database import engine, get_session

router = APIRouter()

from extractor import Extractor

extractor = Extractor()

def process_job(job_id: int):
    """
    Background task to run extraction.
    """
    with Session(engine) as session:
        job = session.get(Job, job_id)
        if not job:
            return
        
        job.status = "processing"
        session.add(job)
        session.commit()
        
        try:
            # Run extraction
            file_path = os.path.join("uploads", job.filename)
            data = extractor.extract(file_path)
            
            # Create Document
            doc = Document(
                job_id=job.id,
                vendor_name=data.get("vendor_name"),
                document_date=data.get("document_date"),
                invoice_number=data.get("invoice_number"),
                patient_name=data.get("patient_name"),
                total=data.get("total"),
                currency=data.get("currency", "USD"),
                confidence=data.get("confidence", 0.0)
            )
            session.add(doc)
            session.commit()
            session.refresh(doc)
            
            # Create LineItems (if any)
            # data["line_items"] is a list
            for li in data.get("line_items", []):
                line = LineItem(
                    doc_id=doc.id,
                    line_no=li.get("line_no", 0),
                    description=li.get("description"),
                    quantity=li.get("quantity"),
                    unit_price=li.get("unit_price"), # Added this
                    amount=li.get("amount")
                )
                session.add(line)
            
            job.status = "completed"
            session.add(job)
            session.commit()

        except Exception as e:
            print(f"Extraction failed: {e}")
            job.status = "failed"
            session.add(job)
            session.commit()

@router.post("/jobs")
async def create_job(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    session: Session = Depends(get_session)
):
    # Save file
    safe_filename = file.filename.replace(" ", "_").replace("/", "_")
    file_path = os.path.join("uploads", safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Create Job record
    job = Job(filename=safe_filename, status="pending")
    session.add(job)
    session.commit()
    session.refresh(job)
    
    # Trigger background processing
    background_tasks.add_task(process_job, job.id)
    
    return {"job_id": job.id, "status": "pending"}

@router.get("/jobs")
def list_jobs(session: Session = Depends(get_session)):
    """List all jobs ordered by creation date descending, with document details."""
    statement = select(Job, Document).join(Document, isouter=True).order_by(desc(Job.created_at))
    results = session.exec(statement).all()
    
    enriched_jobs = []
    for job, document in results:
        job_dict = job.model_dump()
        if document:
            job_dict["invoice_number"] = document.invoice_number
            job_dict["total"] = document.total
            job_dict["document_date"] = document.document_date
            job_dict["vendor_name"] = document.vendor_name
            job_dict["currency"] = document.currency
        else:
            job_dict["invoice_number"] = None
            job_dict["total"] = None
            job_dict["document_date"] = None
            job_dict["vendor_name"] = None
            job_dict["currency"] = None
        enriched_jobs.append(job_dict)
        
    return enriched_jobs

@router.get("/jobs/export_all")
def export_all_jobs_csv(ids: str = None, session: Session = Depends(get_session)):
    """Export all completed jobs to a single CSV. Optional: filter by IDs."""
    query = select(Job).where(Job.status == "completed").order_by(desc(Job.created_at))
    
    if ids:
        id_list = [int(id) for id in ids.split(",")]
        query = query.where(Job.id.in_(id_list))
        
    jobs = session.exec(query).all()
    
    if not jobs:
        raise HTTPException(status_code=404, detail="No completed jobs found")

    filename = "all_invoices_export.csv"
    file_path = os.path.join("uploads", filename)
    
    with open(file_path, mode="w", newline="", encoding="utf-8") as csvfile:
        fieldnames = ["External ID", "Account", "Vendor", "Date", "Amount", "Item", "Quantity", "Location", "Patient Name"]
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        
        writer.writeheader()
        
        for job in jobs:
            # Fetch document
            statement = select(Document).where(Document.job_id == job.id)
            document = session.exec(statement).first()
            if not document:
                continue

            if document.line_items:
                for item in document.line_items:
                    desc_lower = (item.description or "").lower()
                    if "shipping" in desc_lower:
                        account = "5014 All Product Cost of Goods Sold : Shipping and Handling"
                    else:
                        account = "5010 All Product Cost of Goods Sold : Lab Costs"

                    row = {
                        "External ID": getattr(document, "invoice_number", ""),
                        "Account": account,
                        "Vendor": "AVANTE OPTICS INC",
                        "Date": document.document_date,
                        "Amount": item.amount,
                        "Item": item.description,
                        "Quantity": item.quantity,
                        "Location": "Phoenix",
                        "Patient Name": getattr(document, "patient_name", "") or ""
                    }
                    writer.writerow(row)
    
    return FileResponse(file_path, media_type="text/csv", filename=filename)

@router.get("/jobs/{job_id}")
def get_job_status(job_id: int, session: Session = Depends(get_session)):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.get("/jobs/{job_id}/data")
def get_job_data(job_id: int, session: Session = Depends(get_session)):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Fetch document
    statement = select(Document).where(Document.job_id == job_id)
    results = session.exec(statement)
    document = results.first()
    
    if not document:
        return {"document": None, "line_items": []}
    
    return {
        "document": document,
        "line_items": document.line_items
    }

@router.put("/jobs/{job_id}/data")
def update_job_data(job_id: int, data: dict, session: Session = Depends(get_session)):
    """
    Update document and line items.
    Expects payload: { "document": {...}, "line_items": [...] }
    """
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Update Document
    if "document" in data:
        doc_data = data["document"]
        statement = select(Document).where(Document.job_id == job_id)
        document = session.exec(statement).first()
        if document:
            document.vendor_name = doc_data.get("vendor_name", document.vendor_name)
            document.total = doc_data.get("total", document.total)
            document.document_date = doc_data.get("document_date", document.document_date)
            document.invoice_number = doc_data.get("invoice_number", document.invoice_number)
            document.patient_name = doc_data.get("patient_name", document.patient_name)
            # Add other fields as needed
            session.add(document)
            
    # Update Line Items (Full Replace Strategy for simplicity)
    if "line_items" in data:
        # Find doc id
        statement = select(Document).where(Document.job_id == job_id)
        document = session.exec(statement).first()
        if document:
            # Delete old items
            for item in document.line_items:
                session.delete(item)
            
            # Add new items
            for li in data["line_items"]:
                line = LineItem(
                    doc_id=document.id,
                    line_no=li.get("line_no", 0),
                    description=li.get("description"),
                    quantity=li.get("quantity"),
                    amount=li.get("amount"),
                    unit_price=li.get("unit_price")
                )
                session.add(line)

    session.commit()
    return {"status": "updated"}

import csv

@router.get("/jobs/{job_id}/export")
def export_job_csv(job_id: int, session: Session = Depends(get_session)):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    statement = select(Document).where(Document.job_id == job_id)
    document = session.exec(statement).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document data not found")

    filename = f"export_{job_id}.csv"
    file_path = os.path.join("uploads", filename)
    
    with open(file_path, mode="w", newline="", encoding="utf-8") as csvfile:
        fieldnames = ["External ID", "Account", "Vendor", "Date", "Amount", "Item", "Quantity", "Location", "Patient Name"]
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        
        writer.writeheader()
        
        if document.line_items:
            for item in document.line_items:
                desc_lower = (item.description or "").lower()
                if "shipping" in desc_lower:
                    account = "5014 All Product Cost of Goods Sold : Shipping and Handling"
                else:
                    account = "5010 All Product Cost of Goods Sold : Lab Costs"

                row = {
                    "External ID": getattr(document, "invoice_number", ""),
                    "Account": account,
                    "Vendor": "AVANTE OPTICS INC",
                    "Date": document.document_date,
                    "Amount": item.amount,
                    "Item": item.description,
                    "Quantity": item.quantity,
                    "Location": "Phoenix",
                    "Patient Name": getattr(document, "patient_name", "") or ""
                }
                writer.writerow(row)
    
    return FileResponse(file_path, media_type="text/csv", filename=filename)

@router.delete("/jobs/{job_id}")
def delete_job(job_id: int, session: Session = Depends(get_session)):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Delete Document and LineItems
    statement = select(Document).where(Document.job_id == job_id)
    document = session.exec(statement).first()
    if document:
        # Delete line items
        for item in document.line_items:
            session.delete(item)
        session.delete(document)
        
    # Delete file
    try:
        if job.filename:
            file_path = os.path.join("uploads", job.filename)
            if os.path.exists(file_path):
                os.remove(file_path)
    except Exception as e:
        print(f"Error deleting file: {e}")

    # Delete Job
    session.delete(job)
    session.commit()
    return {"status": "deleted"}
