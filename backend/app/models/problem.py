from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum as SqlEnum,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import (
    DesiredSolution,
    ProblemCategory,
    ProblemFrequency,
    ProblemSeverity,
    ProblemStatus,
)


def _enum_values(enum_class: type) -> list[str]:
    return [member.value for member in enum_class]


class Problem(Base):
    """A real-world problem submitted by a member of the community."""

    __tablename__ = "problems"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[ProblemCategory] = mapped_column(
        SqlEnum(
            ProblemCategory,
            name="problem_category",
            native_enum=False,
            length=32,
            values_callable=_enum_values,
        ),
        nullable=False,
        index=True,
    )
    target_audience: Mapped[str] = mapped_column(String(200), nullable=False)
    frequency: Mapped[ProblemFrequency] = mapped_column(
        SqlEnum(
            ProblemFrequency,
            name="problem_frequency",
            native_enum=False,
            length=32,
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    severity: Mapped[ProblemSeverity] = mapped_column(
        SqlEnum(
            ProblemSeverity,
            name="problem_severity",
            native_enum=False,
            length=32,
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    attempted_solutions: Mapped[str] = mapped_column(Text, nullable=False, default="")
    desired_solution: Mapped[DesiredSolution] = mapped_column(
        SqlEnum(
            DesiredSolution,
            name="desired_solution",
            native_enum=False,
            length=32,
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    is_anonymous: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    status: Mapped[ProblemStatus] = mapped_column(
        SqlEnum(
            ProblemStatus,
            name="problem_status",
            native_enum=False,
            length=32,
            values_callable=_enum_values,
        ),
        nullable=False,
        default=ProblemStatus.OPEN,
        server_default=ProblemStatus.OPEN.value,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )

    def __repr__(self) -> str:
        return f"<Problem id={self.id!r} title={self.title!r}>"
