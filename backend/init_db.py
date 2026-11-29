"""Initialize PoshanPulse database schema and seed fictional hackathon demo records."""
from app.database.seed import seed_database
from app.database.session import Base, SessionLocal, engine


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        summary = seed_database(db)
        print(f"Database initialized & seeded: {summary}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
