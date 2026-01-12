from datetime import datetime
from typing import List, Optional
from sqlmodel import Field, SQLModel, Relationship

class Job(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    filename: str
    status: str = Field(default="pending")  # pending, processing, completed, failed
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    documents: List["Document"] = Relationship(back_populates="job")

class Document(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    job_id: Optional[int] = Field(default=None, foreign_key="job.id")
    job: Optional[Job] = Relationship(back_populates="documents")
    
    vendor_name: Optional[str] = None
    document_date: Optional[str] = None # ISO format
    invoice_number: Optional[str] = Field(default=None)
    patient_name: Optional[str] = Field(default=None)
    subtotal: Optional[float] = None
    tax: Optional[float] = None
    total: Optional[float] = None
    currency: str = Field(default="USD")
    confidence: float = Field(default=0.0)
    
    line_items: List["LineItem"] = Relationship(back_populates="document")

class LineItem(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    doc_id: Optional[int] = Field(default=None, foreign_key="document.id")
    document: Optional[Document] = Relationship(back_populates="line_items")
    
    line_no: int
    description: Optional[str] = None
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    amount: Optional[float] = None
    confidence: float = Field(default=0.0)
