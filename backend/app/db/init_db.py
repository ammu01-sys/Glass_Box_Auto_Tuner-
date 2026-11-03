import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Import Base and all models so SQLAlchemy registers them
from app.db.models import Base, SessionModel, DatasetModel, ExperimentModel, ReportModel, SupportMessageModel

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./glassbox.db")

# Create SQLite engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)

# SessionLocal factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    # Ensure local directory exists for SQLite
    if DATABASE_URL.startswith("sqlite:///"):
        db_path = DATABASE_URL.replace("sqlite:///", "")
        db_dir = os.path.dirname(db_path)
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)
            
    Base.metadata.create_all(bind=engine)
    
    # Safe SQLite column migration
    try:
        from sqlalchemy import text
        with engine.connect() as conn:
            # Check if sessions has user_id
            cursor = conn.execute(text("PRAGMA table_info(sessions)"))
            columns = [row[1] for row in cursor.fetchall()]
            if "user_id" not in columns:
                conn.execute(text("ALTER TABLE sessions ADD COLUMN user_id VARCHAR REFERENCES users(id)"))
                conn.commit()
    except Exception as e:
        print(f"[init_db] Note on migration: {e}")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
