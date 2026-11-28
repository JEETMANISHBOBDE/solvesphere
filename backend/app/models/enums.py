from enum import Enum


class ProblemCategory(str, Enum):
    TECHNOLOGY = "technology"
    EDUCATION = "education"
    PRODUCTIVITY = "productivity"
    BUSINESS = "business"
    FINANCE = "finance"
    LIFESTYLE = "lifestyle"
    HEALTHCARE = "healthcare"
    OTHER = "other"


class ProblemFrequency(str, Enum):
    RARELY = "rarely"
    OCCASIONALLY = "occasionally"
    FREQUENTLY = "frequently"
    DAILY = "daily"
    CONSTANT = "constant"


class ProblemSeverity(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    SEVERE = "severe"


class DesiredSolution(str, Enum):
    EXISTING_TOOL = "existing_tool"
    PROFESSIONAL_SERVICE = "professional_service"
    COMMUNITY_ADVICE = "community_advice"
    NEW_PRODUCT = "new_product"
    NOT_SURE = "not_sure"


class ProblemStatus(str, Enum):
    OPEN = "open"
    UNDER_INVESTIGATION = "under_investigation"
    SOLUTION_PROPOSED = "solution_proposed"
    SOLVED = "solved"


class ProblemSort(str, Enum):
    NEWEST = "newest"
    OLDEST = "oldest"
    SEVERITY = "severity"
    POPULAR = "popular"
    DISCUSSED = "discussed"
