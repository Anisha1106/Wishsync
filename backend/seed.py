import os
import sys
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.contact import Contact
from app.models.memory import ContactMemory
from app.models.embedding import MemoryEmbedding
from app.models.integration import PlatformConnection
from app.core.security import get_password_hash
from app.services.memory_service import MemoryService
from app.services.scheduling_service import SchedulingService
from app.schemas.message import ScheduleMessageRequest


def seed_database():
    print("🌱 Seeding WishSync database with realistic portfolio demo data...")
    db = SessionLocal()
    try:
        # 1. Create or fetch demo user
        demo_email = "demo@wishsync.io"
        user = db.query(User).filter(User.email == demo_email).first()
        if not user:
            user = User(
                email=demo_email,
                hashed_password=get_password_hash("Password123!"),
                full_name="Alex Rivera",
                default_timezone="America/New_York"
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"✅ Created demo user: {demo_email} (password: Password123!)")
        else:
            print(f"ℹ️ Demo user already exists: {demo_email}")

        # 2. Add sample contacts if none exist
        contacts_count = db.query(Contact).filter(Contact.user_id == user.id).count()
        if contacts_count == 0:
            today = date.today()
            # Contact 1: Birthday today!
            c1 = Contact(
                user_id=user.id,
                first_name="Maya",
                last_name="Lin",
                birth_date=today,
                preferred_platform="mock",
                recipient_identifier="@mayalin",
                timezone="America/New_York",
                relationship_type="Best Friend",
                preferred_tone="funny",
                custom_notes="Loves hiking, matcha lattes, and indie rock"
            )
            # Contact 2: Birthday in 4 days
            bday2 = today + timedelta(days=4)
            c2 = Contact(
                user_id=user.id,
                first_name="Rohan",
                last_name="Sharma",
                birth_date=bday2,
                preferred_platform="telegram",
                recipient_identifier="987654321",
                timezone="Asia/Kolkata",
                relationship_type="Colleague",
                preferred_tone="friendly",
                custom_notes="Senior Backend Architect, mentor on distributed systems"
            )
            # Contact 3: Birthday in 15 days
            bday3 = today + timedelta(days=15)
            c3 = Contact(
                user_id=user.id,
                first_name="Elena",
                last_name="Rostova",
                birth_date=bday3,
                preferred_platform="whatsapp",
                recipient_identifier="+14155552671",
                timezone="Europe/London",
                relationship_type="Family",
                preferred_tone="emotional",
                custom_notes="Cousin in London, loves classical piano and painting"
            )
            # Contact 4: Birthday in 28 days
            bday4 = today + timedelta(days=28)
            c4 = Contact(
                user_id=user.id,
                first_name="Dr. David",
                last_name="Kim",
                birth_date=bday4,
                preferred_platform="mock",
                recipient_identifier="@davidkim_ai",
                timezone="America/Los_Angeles",
                relationship_type="Mentor",
                preferred_tone="professional",
                custom_notes="PhD Advisor in Machine Learning & Information Retrieval"
            )

            db.add_all([c1, c2, c3, c4])
            db.commit()
            db.refresh(c1)
            db.refresh(c2)
            db.refresh(c3)
            db.refresh(c4)
            print("✅ Created 4 sample contacts across multiple timezones")

            # 3. Add rich memories & vectorize with pgvector
            mems_to_add = [
                # Maya
                (c1, "shared_memory", "Yosemite Backpacking Trip", "We spent 4 days hiking Half Dome and surviving on marshmallows and campfire stories under the stars in Yosemite.", "funny", 5),
                (c1, "hobby", "Specialty Coffee Addiction", "Obsessed with pour-over Ethiopian beans and hunting down artisan coffee roasters every Saturday morning.", "cheerful", 4),
                (c1, "event", "College Hackathon Champions", "We pulled an all-nighter building an open-source tool and ended up winning first place at HackNY.", "nostalgic", 5),
                # Rohan
                (c2, "shared_memory", "Database Outage War Room", "Rohan guided our team through an emergency PostgreSQL failover incident with calm humor and pizza.", "funny", 4),
                (c2, "interest", "Distributed Systems & Raft Consensus", "Passionate about consensus protocols, Kafka architecture, and reading ACM papers on weekends.", "cheerful", 4),
                # Elena
                (c3, "shared_memory", "Summer in Venice", "We spent a magical evening getting lost in the canals of Venice and eating handmade pistachio gelato.", "emotional", 5),
                (c3, "hobby", "Classical Piano & Chopin", "Has been practicing Chopin's Nocturne in E-flat major for months and loves evening recitals.", "nostalgic", 4),
                # Dr. Kim
                (c4, "event", "Research Paper Acceptance", "Dr. Kim reviewed our vector similarity search paper and helped refine our retrieval evaluation methodology.", "professional", 5),
            ]

            for contact_obj, cat, title, content, tone, score in mems_to_add:
                mem = ContactMemory(
                    user_id=user.id,
                    contact_id=contact_obj.id,
                    category=cat,
                    title=title,
                    content=content,
                    emotional_tone=tone,
                    importance_score=score
                )
                db.add(mem)
                db.commit()
                db.refresh(mem)
                MemoryService._create_embeddings_for_memory(db, user.id, contact_obj.id, mem)

            print("✅ Vectorized all sample memories into PostgreSQL with pgvector embeddings")

            # 4. Schedule automatic birthday wishes
            SchedulingService.schedule_birthday(
                db=db,
                user=user,
                request=ScheduleMessageRequest(contact_id=c1.id, tone="funny", length="short")
            )
            SchedulingService.schedule_birthday(
                db=db,
                user=user,
                request=ScheduleMessageRequest(contact_id=c2.id, tone="friendly", length="short")
            )
            SchedulingService.schedule_birthday(
                db=db,
                user=user,
                request=ScheduleMessageRequest(contact_id=c3.id, tone="emotional", length="long")
            )
            print("✅ Pre-generated AI wishes & scheduled 12:00 AM delivery jobs")

        print("🎉 Seeding completed successfully! Login with demo@wishsync.io / Password123!")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()

