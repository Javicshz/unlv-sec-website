/* events.js: settings for the Events page.
   The events themselves are in src/content/events/ (one YAML file each,
   editable in the CMS at /admin/). */

// Event types, in the order the filter buttons show them. Adding a type
// here also needs it added to the schema in src/content.config.ts and
// the CMS options in public/admin/config.yml.
export const eventTypes = ["Meeting", "Workshop", "Career", "Hackathon", "Social"];

// Weekly rhythm shown beside the list on the Events page.
export const weekly = [
  "Wednesday, 6 PM: workshop or meeting. Alternates each week.",
  "Friday, 4 PM: project hours. Teams work in the same room.",
  "All week: Discord for help, teammates and reminders.",
];
