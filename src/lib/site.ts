export const siteConfig = {
  name: "SolveSphere",
  tagline: "Every problem deserves a better solution.",
  description: "Find people facing the same problems, discover practical software, and work through what still needs a solution.",
  url: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://solvesphere.app",
};

export const mainNav = [
  { label: "Explore", href: "/problems" },
  { label: "Tools", href: "/solutions" },
  { label: "Community", href: "/community" },
];

export const footerNav = [
  { title: "Discovery", links: [
    { label: "Explore problems", href: "/problems" },
    { label: "Tool directory", href: "/solutions" },
    { label: "Unsolved problems", href: "/problems?status=unsolved" },
  ] },
  { title: "SolveSphere", links: [
    { label: "Community", href: "/community" },
    { label: "About", href: "/about" },
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ] },
];

