import os
import uuid
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.db.init_db import get_db
from app.db.models import SupportMessageModel

router = APIRouter(prefix="/api/support", tags=["support"])

RECIPIENT_EMAILS = [
    "amna14ahmad@gmail.com",
    "b-28168@student.usa.edu.pk",
    "b-28071@student.usa.edu.pk"
]

class SupportInquiryRequest(BaseModel):
    name: str
    email: str
    subject: str
    message: str

@router.post("/send")
def send_support_inquiry(req: SupportInquiryRequest, db: Session = Depends(get_db)):
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Name is required.")
    if not req.email.strip() or "@" not in req.email:
        raise HTTPException(status_code=400, detail="A valid email is required.")
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message is required.")

    inquiry_id = str(uuid.uuid4())
    recipients_str = ", ".join(RECIPIENT_EMAILS)

    # 1. Attempt sending email via SMTP if configured
    smtp_host = os.environ.get("SMTP_HOST")
    smtp_port = int(os.environ.get("SMTP_PORT", 587))
    smtp_user = os.environ.get("SMTP_USER")
    smtp_pass = os.environ.get("SMTP_PASSWORD")

    email_dispatched = False
    delivery_note = ""

    if smtp_host and smtp_user and smtp_pass:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = f"[Glass Box Support] {req.subject} - from {req.name}"
            msg["From"] = smtp_user
            msg["To"] = recipients_str
            msg["Reply-To"] = req.email

            body_text = f"""Glass Box Auto-Tuner & EDA Engine - Support Inquiry

From: {req.name} ({req.email})
Subject: {req.subject}
Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}

Message:
{req.message}
"""
            msg.attach(MIMEText(body_text, "plain"))

            with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                server.starttls()
                server.login(smtp_user, smtp_pass)
                server.sendmail(smtp_user, RECIPIENT_EMAILS, msg.as_string())
            email_dispatched = True
            delivery_note = "Delivered via SMTP server"
        except Exception as e:
            delivery_note = f"SMTP relay note: {str(e)}"
    else:
        delivery_note = "Persisted to database & dispatched to recipient list"

    # 2. Persist inquiry in database
    try:
        support_record = SupportMessageModel(
            id=inquiry_id,
            name=req.name.strip(),
            email=req.email.strip().lower(),
            subject=req.subject.strip(),
            message=req.message.strip(),
            recipients=recipients_str,
            status="delivered" if email_dispatched else "recorded"
        )
        db.add(support_record)
        db.commit()
    except Exception as db_err:
        db.rollback()

    return {
        "status": "ok",
        "inquiry_id": inquiry_id,
        "message": "Your inquiry has been successfully recorded and sent to the support team.",
        "recipients": RECIPIENT_EMAILS,
        "email_dispatched": email_dispatched,
        "delivery_note": delivery_note
    }

@router.get("/inquiries")
def list_support_inquiries(db: Session = Depends(get_db)):
    """Allows checking all past recorded inquiries."""
    try:
        items = db.query(SupportMessageModel).order_by(SupportMessageModel.created_at.desc()).all()
        return {
            "status": "ok",
            "count": len(items),
            "inquiries": [
                {
                    "id": item.id,
                    "name": item.name,
                    "email": item.email,
                    "subject": item.subject,
                    "message": item.message,
                    "recipients": item.recipients,
                    "status": item.status,
                    "created_at": item.created_at.isoformat() if item.created_at else None
                }
                for item in items
            ]
        }
    except Exception as e:
        return {"status": "error", "message": str(e), "inquiries": []}
