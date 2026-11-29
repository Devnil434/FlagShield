import logging
from app.db.database import SessionLocal, engine, Base
from app.db.models import Service, ServiceDependency, FlagMapping

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("flagshield.seed")

def seed():
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.query(Service).count() > 0:
            logger.info("Database already contains services. Skipping seed.")
            return

        logger.info("Seeding services...")
        s1 = Service(id=1, name="API Gateway", description="Public edge gateway", criticality="critical", status="healthy")
        s2 = Service(id=2, name="Payment Service", description="Processes customer transactions", criticality="critical", status="healthy")
        s3 = Service(id=3, name="User Service", description="User identity and profiles", criticality="medium", status="healthy")
        s4 = Service(id=4, name="PostgreSQL", description="Primary relational database", criticality="critical", status="healthy")
        s5 = Service(id=5, name="Redis", description="Distributed caching layer", criticality="medium", status="healthy")

        db.add_all([s1, s2, s3, s4, s5])
        db.commit()

        logger.info("Seeding dependencies...")
        d1 = ServiceDependency(source_service_id=1, target_service_id=2, relationship_type="depends_on")
        d2 = ServiceDependency(source_service_id=1, target_service_id=3, relationship_type="depends_on")
        d3 = ServiceDependency(source_service_id=2, target_service_id=4, relationship_type="depends_on")
        d4 = ServiceDependency(source_service_id=2, target_service_id=5, relationship_type="depends_on")
        d5 = ServiceDependency(source_service_id=3, target_service_id=4, relationship_type="depends_on")

        db.add_all([d1, d2, d3, d4, d5])
        db.commit()

        logger.info("Seeding flag mappings...")
        m1 = FlagMapping(flag_key="new_payment_engine", flagsmith_project_id="1", service_id=2, description="Switches payment gateway engine")
        m2 = FlagMapping(flag_key="new_payment_engine", flagsmith_project_id="1", service_id=1, description="Routes traffic to new payment endpoints")
        m3 = FlagMapping(flag_key="ai_recommendations", flagsmith_project_id="1", service_id=3, description="AI product recommendations")
        m4 = FlagMapping(flag_key="new_checkout_flow", flagsmith_project_id="1", service_id=1, description="Revamped checkout flow")
        m5 = FlagMapping(flag_key="redis_cache_v2", flagsmith_project_id="1", service_id=5, description="Next-gen redis clustering")
        m6 = FlagMapping(flag_key="user_analytics_v2", flagsmith_project_id="1", service_id=3, description="Enhanced user tracking telemetry")

        db.add_all([m1, m2, m3, m4, m5, m6])
        db.commit()

        logger.info("Seeding completed successfully: 5 services, 5 dependencies, 6 flag mappings.")

if __name__ == "__main__":
    seed()
