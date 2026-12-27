/* =====================================================================
   rebelhacks.js: content for /rebelhacks/.
   Facts come from rebelhacks.com (checked Dec 2026). Update here when
   the official site changes. The official site is the source of truth.
   ===================================================================== */

export const rebelhacks = {
  name: "RebelHacks",
  year: 2027,
  // ISO times in Las Vegas time (-08:00 in February). Used by the countdown.
  start: "2027-02-20T08:00:00-08:00",
  end: "2027-02-21T17:00:00-08:00",
  dates: "Saturday, February 20 to Sunday, February 21, 2027",
  place: "SEB Auditorium, UNLV. Overnight building on the first floor of AEB.",
  summary: "UNLV’s student hackathon. 24 hours to form a team, build something and show it to the judges. Free for university students of any major. Food included.",
  facts: [
    { k: "24", v: "hours" },
    { k: "$5K+", v: "in prizes" },
    { k: "1–5", v: "people per team" },
    { k: "$0", v: "to attend" },
  ],
  prizes: [
    { title: "Best project overall", amount: "$2,500", text: "Grand prize. Every team is entered automatically." },
    { title: "Mystery tracks", amount: "3 × $750", text: "Three tracks revealed on event day." },
    { title: "Beginner track", amount: "$500", text: "For teams attending RebelHacks for the first time." },
  ],
  schedule: [
    { when: "Sat morning", what: "Check-in and opening ceremony" },
    { when: "Sat", what: "Team matching, then hacking starts" },
    { when: "Sat night", what: "Overnight building in AEB, mentors on hand" },
    { when: "Sun morning", what: "Projects due" },
    { when: "Sun afternoon", what: "Judging and awards" },
  ],
  // Clubs that make RebelHacks happen. Logos live in public/images/logos/.
  // logo: "" shows a text badge instead (no logo on file yet).
  partners: [
    { name: "Software Engineering Club", short: "SEC", logo: "/images/logo.png", url: "/" },
    { name: "Claude Builder Club", short: "CBC", logo: "", url: "/clubs/#claude-builder-club" },
    { name: "Girls Who Code", short: "GWC", logo: "/images/logos/girls-who-code.png", url: "" },
    { name: "LAVA", short: "LAVA", logo: "/images/logos/lava.png", url: "" },
  ],
  sponsors: [
    { name: "Anthropic", url: "https://www.anthropic.com" },
    { name: "College of Southern Nevada", url: "https://www.csn.edu/education-and-training/workforce-development" },
    { name: "ElevenLabs", url: "https://elevenlabs.io" },
    { name: "UNLV Howard R. Hughes College of Engineering", url: "https://www.unlv.edu/engineering" },
  ],
  // Second hackathon, fall 2027. TODO: set the date when confirmed.
  fall: {
    title: "A second RebelHacks this fall",
    when: "Fall 2027, date to be announced",
    text: "We are planning a second hackathon in fall 2027. Joining SEC, the Claude Builder Club, Girls Who Code and LAVA as partners: Layer Zero and the UNLV Cyber Clinic.",
    partners: [
      { name: "Layer Zero", short: "L0", logo: "" },
      { name: "Cyber Clinic", short: "CC", logo: "" },
    ],
  },
  email: "info@rebelhacks.com",
};
