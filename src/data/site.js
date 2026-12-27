/* =====================================================================
   site.js: club-wide settings, links, navigation and FAQs.
   Edit text here and every page that uses it updates on the next build.
   Values marked TODO are placeholders the board should confirm.
   ===================================================================== */

export const site = {
  name: "UNLV Software Engineering Club",
  short: "SEC",
  // One sentence used in search results and link previews when a page has no description of its own.
  description:
    "The Software Engineering Club (SEC) at UNLV helps students grow as software engineers through workshops, team projects, career nights and the RebelHacks hackathon in Las Vegas.",
  // Words search engines associate with the site. Keep them honest and specific.
  keywords: [
    "UNLV", "UNLV Software Engineering Club", "UNLV SEC", "software engineering", "computer science UNLV",
    "UNLV computer science club", "UNLV coding club", "RebelHacks", "UNLV hackathon", "Las Vegas hackathon",
    "Las Vegas tech students", "UNLV AI club", "UNLV Data Science", "Claude Builder Club UNLV",
    "Howard R. Hughes College of Engineering", "student developers Las Vegas"
  ],
  location: { campus: "University of Nevada, Las Vegas", city: "Las Vegas", region: "NV", country: "US" },
  // TODO: replace with the club inbox. Shown on the contact page only; forms go through the API.
  email: "unlvsec@example.com",
};

// External links. Real links come from the club Linktree (linktr.ee/unlvSEC).
export const links = {
  discord: "https://discord.gg/kf4b4B27xz",
  instagram: "https://www.instagram.com/unlv_sec/",
  linkedin: "https://www.linkedin.com/company/unlvsec/",
  involvement: "https://involvementcenter.unlv.edu/organization/sec",
  linktree: "https://linktr.ee/unlvSEC",
  aiDataScience: "https://involvementcenter.unlv.edu/organization/aidatascience",
  rebelhacks: "https://rebelhacks.com/",
  rebelhacksRegister: "https://portal.rebelhacks.com/",
  rebelhacksLinkedin: "https://www.linkedin.com/company/rebelhacks/",
};

// Main menu, in order. The Rebel REPO page is left out on purpose (unlisted).
export const nav = [
  { href: "/", label: "Home" },
  { href: "/about/", label: "About" },
  { href: "/board/", label: "Board" },
  { href: "/events/", label: "Events" },
  { href: "/projects/", label: "Projects" },
  { href: "/blog/", label: "Blog" },
  { href: "/resources/", label: "Resources" },
  { href: "/clubs/", label: "Clubs" },
  { href: "/rebelhacks/", label: "RebelHacks" },
  { href: "/contact/", label: "Contact" },
];

// Footer row. Kept to one line on desktop.
export const footerLinks = [
  { href: "/", label: "Home" },
  { href: "/about/", label: "About" },
  { href: "/events/", label: "Events" },
  { href: "/blog/", label: "Blog" },
  { href: "/resources/", label: "Resources" },
  { href: links.discord, label: "Discord" },
  { href: links.instagram, label: "Instagram" },
  { href: links.linkedin, label: "LinkedIn" },
  { href: links.involvement, label: "Involvement Center" },
  { href: "/contact/", label: "Contact" },
];

export const faqs = [
  { q: "Do I need to be a computer science major?", a: "No. Anyone at UNLV can join. Members come from engineering, math, business, art and more." },
  { q: "Do I need coding experience?", a: "No. Workshops start from zero, and project teams pair new members with someone who has done it before." },
  { q: "Can I join if I am not a computer science major?", a: "Yes. Members come from every major. If you want to build software, you belong here." },
  { q: "How do I officially join?", a: "Join SEC on the UNLV Involvement Center and say hi on Discord. That’s it." },
  { q: "How much time does it take?", a: "Come when you can. Most members spend two to four hours a week between meetings and project work." },
  { q: "Are the AI and Data Science club and the Claude Builder Club separate?", a: "They are their own clubs with their own meetings, and both are part of the SEC family. Join one, two or all three." },
];
