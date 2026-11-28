import {
  Briefcase,
  Cpu,
  GraduationCap,
  HeartPulse,
  Shapes,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";

import type { ProblemCategory } from "@/lib/api/problems";
import type { LucideIcon } from "lucide-react";

interface Category {
  slug: ProblemCategory;
  name: string;
  description: string;
  icon: LucideIcon;
}

export const categories: Category[] = [
  {
    slug: "technology",
    name: "Technology",
    description:
      "Devices, software, privacy and the tools that should simply work.",
    icon: Cpu,
  },
  {
    slug: "education",
    name: "Education",
    description: "Studying, teaching, learning paths and everything in between.",
    icon: GraduationCap,
  },
  {
    slug: "productivity",
    name: "Productivity",
    description: "Focus, planning and getting through the work that matters.",
    icon: Zap,
  },
  {
    slug: "business",
    name: "Business",
    description: "Operations, customers, teams and building something durable.",
    icon: Briefcase,
  },
  {
    slug: "finance",
    name: "Finance",
    description: "Money in, money out, invoices, taxes and savings habits.",
    icon: Wallet,
  },
  {
    slug: "lifestyle",
    name: "Lifestyle",
    description: "Home, habits, travel and the small frictions of daily life.",
    icon: Sparkles,
  },
  {
    slug: "healthcare",
    name: "Healthcare",
    description: "Care, wellbeing, appointments and making sense of information.",
    icon: HeartPulse,
  },
  {
    slug: "other",
    name: "Other",
    description: "The problems that do not fit neatly into a single category.",
    icon: Shapes,
  },
];
