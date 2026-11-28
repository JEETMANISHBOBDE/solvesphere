"""Seed the community with realistic problems, comments and votes.

Usage (from backend/):
    python -m scripts.seed            # seed only when the table is empty
    python -m scripts.seed --reset    # wipe community data first
"""

import argparse
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, select

from app.core.database import SessionLocal, engine, init_db
from app.core.migrations import run_migrations
from app.models.community import CommentHelpfulVote, ProblemComment, ProblemVote
from app.models.enums import (
    DesiredSolution,
    ProblemCategory,
    ProblemFrequency,
    ProblemSeverity,
    ProblemStatus,
)
from app.models.problem import Problem

NOW = datetime.now(timezone.utc)

PROBLEMS = [
    {
        "title": "Our clinic loses appointment calls during lunch",
        "description": (
            "The front desk is unstaffed between 12:30 and 13:30. Roughly a fifth of "
            "appointment calls go unanswered, and patients rarely call back. We only "
            "discover the gap when someone mentions it at their next visit."
        ),
        "category": ProblemCategory.HEALTHCARE,
        "target_audience": "Small clinics with two to ten staff",
        "frequency": ProblemFrequency.DAILY,
        "severity": ProblemSeverity.HIGH,
        "attempted_solutions": "A paper logbook and a shared spreadsheet nobody checks.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": True,
        "status": ProblemStatus.OPEN,
        "days_ago": 0.4,
        "votes": 14,
    },
    {
        "title": "Freelance invoices slip through the cracks every month",
        "description": (
            "Invoices go out late because the details live in email threads, a notes app "
            "and my head. At the end of the month I spend a full day reconciling what was "
            "sent, what was paid and what needs chasing."
        ),
        "category": ProblemCategory.FINANCE,
        "target_audience": "Freelancers juggling several clients",
        "frequency": ProblemFrequency.FREQUENTLY,
        "severity": ProblemSeverity.MODERATE,
        "attempted_solutions": "A spreadsheet and calendar reminders on the 1st.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": False,
        "status": ProblemStatus.SOLUTION_PROPOSED,
        "days_ago": 1.2,
        "votes": 11,
    },
    {
        "title": "The team cannot find the latest version of a document",
        "description": (
            "Files are copied into chat, email and three cloud folders. People edit "
            "different copies and we regularly send clients the wrong version. Nobody is "
            "sure which file is the source of truth."
        ),
        "category": ProblemCategory.BUSINESS,
        "target_audience": "Small agencies and in-house teams",
        "frequency": ProblemFrequency.FREQUENTLY,
        "severity": ProblemSeverity.HIGH,
        "attempted_solutions": "A naming convention and a shared drive nobody follows.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": False,
        "status": ProblemStatus.UNDER_INVESTIGATION,
        "days_ago": 2.5,
        "votes": 9,
    },
    {
        "title": "I lose focus every time a notification arrives",
        "description": (
            "Every ping pulls me out of deep work for ten minutes or more. I have tried "
            "turning badges off, but the habit of checking is stronger than the settings. "
            "By the afternoon my actual priorities are untouched."
        ),
        "category": ProblemCategory.PRODUCTIVITY,
        "target_audience": "Knowledge workers and students",
        "frequency": ProblemFrequency.CONSTANT,
        "severity": ProblemSeverity.MODERATE,
        "attempted_solutions": "Do not disturb mode and two website blockers.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": True,
        "status": ProblemStatus.OPEN,
        "days_ago": 3.4,
        "votes": 8,
    },
    {
        "title": "Parents cannot compare school pickup options without calling each school",
        "description": (
            "Every school publishes a different PDF with different terminology. Comparing "
            "pickup times, aftercare costs and catchment areas means a dozen phone calls "
            "and a spreadsheet most parents never finish."
        ),
        "category": ProblemCategory.EDUCATION,
        "target_audience": "Working parents of primary school children",
        "frequency": ProblemFrequency.OCCASIONALLY,
        "severity": ProblemSeverity.MODERATE,
        "attempted_solutions": "A notebook and a group chat with other parents.",
        "desired_solution": DesiredSolution.COMMUNITY_ADVICE,
        "is_anonymous": False,
        "status": ProblemStatus.OPEN,
        "days_ago": 4.1,
        "votes": 7,
    },
    {
        "title": "My grandmother cannot video-call without three reminders",
        "description": (
            "She can answer a call but cannot start one, and every app updates its layout "
            "often enough that her muscle memory breaks. The family ends up calling her on "
            "a landline instead, which defeats the point."
        ),
        "category": ProblemCategory.LIFESTYLE,
        "target_audience": "Older adults and their families",
        "frequency": ProblemFrequency.DAILY,
        "severity": ProblemSeverity.HIGH,
        "attempted_solutions": "Printed instructions taped to the tablet.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": True,
        "status": ProblemStatus.SOLUTION_PROPOSED,
        "days_ago": 5.3,
        "votes": 12,
    },
    {
        "title": "Budgeting apps assume everyone has one bank account",
        "description": (
            "Between a shared account, a business account and two savings pots, every "
            "budgeting tool double-counts transfers or hides half the money. Manual exports "
            "into a spreadsheet are the only thing that works."
        ),
        "category": ProblemCategory.FINANCE,
        "target_audience": "People with multiple accounts or shared finances",
        "frequency": ProblemFrequency.FREQUENTLY,
        "severity": ProblemSeverity.MODERATE,
        "attempted_solutions": "Manual exports into a spreadsheet every Sunday.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": False,
        "status": ProblemStatus.UNDER_INVESTIGATION,
        "days_ago": 6.7,
        "votes": 6,
    },
    {
        "title": "Small studios cannot afford project management software",
        "description": (
            "Every tool that handles time tracking, budgets and client feedback is priced "
            "per seat and quickly costs more than the studio's software budget. We tried "
            "free trials, but migrating every three months wastes more time than it saves."
        ),
        "category": ProblemCategory.BUSINESS,
        "target_audience": "Independent studios with fewer than ten people",
        "frequency": ProblemFrequency.DAILY,
        "severity": ProblemSeverity.HIGH,
        "attempted_solutions": "Spreadsheets and free trials that expire.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": False,
        "status": ProblemStatus.SOLVED,
        "days_ago": 7.9,
        "votes": 15,
    },
    {
        "title": "Finding a reliable plumber takes hours of phone calls",
        "description": (
            "When something leaks, directory listings all look the same: no availability, "
            "no prices and reviews that could be fake. By the time someone answers, the "
            "damage has usually spread."
        ),
        "category": ProblemCategory.LIFESTYLE,
        "target_audience": "Homeowners and renters with urgent repairs",
        "frequency": ProblemFrequency.OCCASIONALLY,
        "severity": ProblemSeverity.SEVERE,
        "attempted_solutions": "Neighbourhood groups and two directory listings.",
        "desired_solution": DesiredSolution.COMMUNITY_ADVICE,
        "is_anonymous": True,
        "status": ProblemStatus.OPEN,
        "days_ago": 9.2,
        "votes": 10,
    },
    {
        "title": "Charity volunteers re-enter the same data in three spreadsheets",
        "description": (
            "Donations, volunteers and event sign-ups each live in a different spreadsheet "
            "owned by a different volunteer. Every month someone copies rows between them "
            "and the totals stop matching."
        ),
        "category": ProblemCategory.PRODUCTIVITY,
        "target_audience": "Small charity operations teams",
        "frequency": ProblemFrequency.DAILY,
        "severity": ProblemSeverity.SEVERE,
        "attempted_solutions": "Copy-paste between tools and a weekly reconciliation.",
        "desired_solution": DesiredSolution.PROFESSIONAL_SERVICE,
        "is_anonymous": False,
        "status": ProblemStatus.SOLUTION_PROPOSED,
        "days_ago": 10.8,
        "votes": 5,
    },
    {
        "title": "Students cannot keep up with lecture recordings",
        "description": (
            "Recordings are three hours long and the useful five minutes are buried "
            "somewhere in the middle. Taking timestamps by hand during a lecture is "
            "impossible, so most students watch everything at double speed and retain little."
        ),
        "category": ProblemCategory.EDUCATION,
        "target_audience": "University students with part-time jobs",
        "frequency": ProblemFrequency.FREQUENTLY,
        "severity": ProblemSeverity.HIGH,
        "attempted_solutions": "Manual timestamps in a notebook and shared summaries.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": False,
        "status": ProblemStatus.SOLVED,
        "days_ago": 12.4,
        "votes": 13,
    },
    {
        "title": "Choosing a health insurance plan is impossible to compare",
        "description": (
            "Every plan uses different terms for the same coverage, and the comparison "
            "tables never include the one thing we need to know: what a normal year of care "
            "would cost. Brokers explain it differently every time."
        ),
        "category": ProblemCategory.HEALTHCARE,
        "target_audience": "Self-employed people and small business owners",
        "frequency": ProblemFrequency.RARELY,
        "severity": ProblemSeverity.SEVERE,
        "attempted_solutions": "Broker calls and three comparison websites.",
        "desired_solution": DesiredSolution.PROFESSIONAL_SERVICE,
        "is_anonymous": True,
        "status": ProblemStatus.OPEN,
        "days_ago": 14.1,
        "votes": 9,
    },
    {
        "title": "Laptops run out of storage every few months",
        "description": (
            "Design files and video exports fill the drive faster than anyone expects. "
            "Cleaning up means guessing which project files are safe to archive, and cloud "
            "backups are scattered across three providers."
        ),
        "category": ProblemCategory.TECHNOLOGY,
        "target_audience": "Designers and video editors",
        "frequency": ProblemFrequency.OCCASIONALLY,
        "severity": ProblemSeverity.MODERATE,
        "attempted_solutions": "External drives and two cloud storage services.",
        "desired_solution": DesiredSolution.EXISTING_TOOL,
        "is_anonymous": False,
        "status": ProblemStatus.UNDER_INVESTIGATION,
        "days_ago": 17.5,
        "votes": 4,
    },
    {
        "title": "I want to volunteer but cannot find local opportunities",
        "description": (
            "Charities each have their own sign-up page and most are out of date. Without a "
            "central place to see who needs help this month, motivation fades before I find "
            "something that fits my schedule."
        ),
        "category": ProblemCategory.OTHER,
        "target_audience": "People new to a city",
        "frequency": ProblemFrequency.OCCASIONALLY,
        "severity": ProblemSeverity.LOW,
        "attempted_solutions": "Searching charity websites one by one.",
        "desired_solution": DesiredSolution.COMMUNITY_ADVICE,
        "is_anonymous": False,
        "status": ProblemStatus.OPEN,
        "days_ago": 21.0,
        "votes": 3,
    },
]

# Comments keyed by the zero-based index of the problem above.
COMMENTS = {
    0: [
        {
            "name": "Maya R.",
            "body": "We routed missed calls into a shared inbox with an auto-reply. It did not fix staffing, but at least nobody disappeared.",
            "helpful": 5,
            "hours_after": 2,
        },
        {
            "name": None,
            "body": "Check whether your phone provider supports a simple IVR. Ours let us record a message for lunch hours for free.",
            "helpful": 3,
            "hours_after": 5,
        },
        {
            "name": "Tom H.",
            "body": "Which provider was that? We are on a contract for another year and the lunch gap is our biggest complaint.",
            "reply_to": 1,
            "helpful": 1,
            "hours_after": 7,
        },
    ],
    1: [
        {
            "name": "Elena V.",
            "body": "A simple invoice tool with automatic reminders cut my end-of-month admin from a day to about an hour.",
            "helpful": 4,
            "hours_after": 3,
        },
        {
            "name": None,
            "body": "If you already use a spreadsheet, add a due-date column and a filter view. It is not glamorous but it works.",
            "helpful": 2,
            "hours_after": 9,
        },
    ],
    2: [
        {
            "name": "Jon P.",
            "body": "Pick one folder as the source of truth and archive everything else read-only. The hard part is the team agreement, not the software.",
            "helpful": 6,
            "hours_after": 4,
        },
        {
            "name": "Amara K.",
            "body": "We use a wiki page that links to the canonical file. It is one rule people actually remember.",
            "reply_to": 0,
            "helpful": 2,
            "hours_after": 8,
        },
    ],
    7: [
        {
            "name": "Luis M.",
            "body": "We moved to a free tier for project management and paid only for time tracking. Splitting the tools saved us about 60%.",
            "helpful": 7,
            "hours_after": 5,
        },
        {
            "name": None,
            "body": "Open-source options are worth a look if someone on the team can maintain them. The hosting cost is usually small.",
            "helpful": 3,
            "hours_after": 12,
        },
        {
            "name": "Sara B.",
            "body": "This is exactly what we needed. Did the free tier include client permissions?",
            "reply_to": 0,
            "helpful": 1,
            "hours_after": 20,
        },
    ],
    9: [
        {
            "name": "Nadia F.",
            "body": "We consolidated donations into one form and gave each volunteer a single row to maintain. The totals started matching immediately.",
            "helpful": 4,
            "hours_after": 6,
        },
        {
            "name": None,
            "body": "Before buying anything, map the fields you actually need. Half of our spreadsheet columns were never used.",
            "helpful": 2,
            "hours_after": 15,
        },
    ],
    10: [
        {
            "name": "Ravi S.",
            "body": "A transcript tool with search made recorded lectures usable. I jump straight to the section instead of watching everything.",
            "helpful": 5,
            "hours_after": 3,
        },
        {
            "name": "Hannah L.",
            "body": "Ask your department whether the lecture platform exposes timestamps. Ours did, we just never knew.",
            "reply_to": 0,
            "helpful": 2,
            "hours_after": 10,
        },
    ],
}

VOTER_IDS = [f"seed-voter-{index:02d}" for index in range(1, 21)]
COMMENTER_IDS = [f"seed-member-{index:02d}" for index in range(1, 13)]


def reset_community_data(session) -> None:
    session.execute(delete(CommentHelpfulVote))
    session.execute(delete(ProblemComment))
    session.execute(delete(ProblemVote))
    session.execute(delete(Problem))
    session.commit()


def seed() -> None:
    init_db()
    run_migrations(engine)

    with SessionLocal() as session:
        existing = session.scalar(select(func.count()).select_from(Problem)) or 0
        if existing:
            print(f"Database already contains {existing} problems; nothing to do.")
            print("Run with --reset to replace the sample community.")
            return

        created_problems: list[Problem] = []

        for index, spec in enumerate(PROBLEMS):
            created_at = NOW - timedelta(days=spec["days_ago"])
            problem = Problem(
                title=spec["title"],
                description=spec["description"],
                category=spec["category"],
                target_audience=spec["target_audience"],
                frequency=spec["frequency"],
                severity=spec["severity"],
                attempted_solutions=spec["attempted_solutions"],
                desired_solution=spec["desired_solution"],
                is_anonymous=spec["is_anonymous"],
                status=spec["status"],
                created_at=created_at,
            )
            session.add(problem)
            session.flush()
            created_problems.append(problem)

            for vote_index in range(spec["votes"]):
                session.add(
                    ProblemVote(
                        problem_id=problem.id,
                        participant_id=VOTER_IDS[vote_index % len(VOTER_IDS)],
                        created_at=created_at + timedelta(minutes=vote_index * 17 + 5),
                    )
                )

        session.flush()

        for problem_index, comments in COMMENTS.items():
            problem = created_problems[problem_index]
            problem_comments: list[ProblemComment] = []

            for comment_index, comment in enumerate(comments):
                author_id = COMMENTER_IDS[comment_index % len(COMMENTER_IDS)]
                parent_id = None
                if "reply_to" in comment:
                    parent_id = problem_comments[comment["reply_to"]].id

                created_at = problem.created_at + timedelta(
                    hours=comment["hours_after"]
                )
                record = ProblemComment(
                    problem_id=problem.id,
                    participant_id=author_id,
                    author_name=comment.get("name"),
                    body=comment["body"],
                    parent_id=parent_id,
                    created_at=created_at,
                )
                session.add(record)
                session.flush()
                problem_comments.append(record)

                for mark_index in range(comment.get("helpful", 0)):
                    voter = VOTER_IDS[(comment_index + mark_index + 3) % len(VOTER_IDS)]
                    if voter == author_id:
                        continue
                    session.add(
                        CommentHelpfulVote(
                            comment_id=record.id,
                            participant_id=voter,
                            created_at=created_at + timedelta(hours=mark_index + 1),
                        )
                    )

        session.commit()
        print(
            f"Seeded {len(created_problems)} problems, "
            f"{sum(len(items) for items in COMMENTS.values())} comments, "
            f"{sum(spec['votes'] for spec in PROBLEMS)} upvotes."
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed SolveSphere community data")
    parser.add_argument(
        "--reset", action="store_true", help="Delete existing community data first"
    )
    args = parser.parse_args()

    if args.reset:
        init_db()
        run_migrations(engine)
        with SessionLocal() as session:
            reset_community_data(session)
            print("Existing community data removed.")

    seed()
