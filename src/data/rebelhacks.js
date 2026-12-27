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
  summary: "UNLV’s student hackathon. 24 hours to form a team, build something new and show it to the judges. All college and university students are invited, every major and skill level, and CSN students are encouraged to join.",
  // Quick facts shown in the "At a glance" box.
  facts: [
    { k: "24", v: "hours of building" },
    { k: "1–5", v: "people per team" },
    { k: "4", v: "partner clubs" },
  ],
  // Ways to take part, shown as cards.
  tracks: [
    { title: "Beginner track", text: "For teams at their first hackathon. Mentors check in all night." },
    { title: "Advanced track", text: "For experienced builders who want a bigger challenge." },
    { title: "Software or hardware", text: "Build an app, a game, a tool or a device. AI tools are allowed." },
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
    { name: "Software Engineering Club", short: "SEC", logo: "/images/logo-circle.svg", url: "/" },
    { name: "Claude Builder Club", short: "CBC", logo: "/images/claude-mascot.svg", url: "/clubs/#claude-builder-club" },
    { name: "Girls Who Code at UNLV", short: "GWC", logo: "/images/logos/girls-who-code.png", url: "https://www.instagram.com/unlvgwc/" },
    { name: "LAVA at UNLV", short: "LAVA", logo: "/images/logos/lava.png", url: "https://linktr.ee/lavaunlv" },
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
      { name: "Layer Zero", short: "L0", logo: "/images/logos/layer-zero.png", url: "https://www.layer-zero.org/" },
      { name: "UNLV Cyber Clinic", short: "CC", logo: "/images/logos/cyber-clinic.png", url: "https://freecyberclinic.org/about" },
    ],
  },
  email: "info@rebelhacks.com",
};
