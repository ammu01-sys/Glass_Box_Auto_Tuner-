from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, Text, Integer, ForeignKey
from sqlalchemy.orm import declarative_base

Base = declarative_base()

class UserModel(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class SessionModel(Base):
    __tablename__ = "sessions"
    id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    dataset_filename = Column(String)

class DatasetModel(Base):
    __tablename__ = "datasets"
    id = Column(String, primary_key=True)
    session_id = Column(String, ForeignKey("sessions.id"))
    raw_path = Column(String)
    cleaned_path = Column(String, nullable=True)
    task_type = Column(String, nullable=True)
    row_count = Column(Integer, nullable=True)
    column_count = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ExperimentModel(Base):
    __tablename__ = "experiments"
    id = Column(String, primary_key=True)
    session_id = Column(String, ForeignKey("sessions.id"))
    model_name = Column(String)
    metrics_json = Column(Text)  # JSON string of all metrics
    hyperparams_json = Column(Text)  # JSON string of hyperparameters
    cv_mean_json = Column(Text)  # JSON string of cross-validation mean scores
    cv_std_json = Column(Text)  # JSON string of cross-validation std scores
    is_best = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class ReportModel(Base):
    __tablename__ = "reports"
    id = Column(String, primary_key=True)
    session_id = Column(String, ForeignKey("sessions.id"))
    report_path = Column(String)
    report_type = Column(String)  # "pdf" or "excel"
    created_at = Column(DateTime, default=datetime.utcnow)

class SupportMessageModel(Base):
    __tablename__ = "support_messages"
    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    recipients = Column(String, nullable=False)
    status = Column(String, default="queued")
    created_at = Column(DateTime, default=datetime.utcnow)

