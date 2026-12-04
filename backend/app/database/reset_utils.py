from __future__ import annotations

from sqlalchemy.orm import Session

from app.database.seed import seed_database
from app.models.models import (
    ActivityLog,
    Alert,
    AnemiaScreening,
    AnonymousDonation,
    Centre,
    Child,
    FollowUp,
    GrowthAssessment,
    GrowthMeasurement,
    Guardian,
    Institution,
    MaternalBloodTest,
    MCPCard,
    MCPCardRecord,
    MCPDocument,
    MCPHealthCheckup,
    MCPVaccination,
    Notification,
    NutritionAssessment,
    Role,
    SyncQueueRecord,
    User,
    VaccinationRecord,
)


def reset_and_reseed_database(db: Session) -> dict[str, int]:
    """Clear transactional and demo tables and re-seed clean hackathon demo records."""
    for model in (
        MCPDocument,
        MCPHealthCheckup,
        MCPVaccination,
        MCPCardRecord,
        SyncQueueRecord,
        ActivityLog,
        Notification,
        VaccinationRecord,
        MaternalBloodTest,
        MCPCard,
        AnonymousDonation,
        FollowUp,
        Alert,
        AnemiaScreening,
        NutritionAssessment,
        GrowthAssessment,
        GrowthMeasurement,
        Child,
        Guardian,
        User,
        Centre,
        Institution,
        Role,
    ):
        db.query(model).delete()
    db.commit()
    return seed_database(db)
