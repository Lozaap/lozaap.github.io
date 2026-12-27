/*
 * =============================================================================
 *  PROJECTS
 *  This is the only file you need to edit to add, change or reorder projects.
 *  The page builds the project cards from this list, in this order.
 *
 *  To add a project:
 *    1. Copy one whole { ... } block below, including the comma after it.
 *    2. Paste it where you want it to appear and change the values.
 *    3. Save a screenshot in assets/projects/ (1600 x 900 px, .webp, .png or .svg)
 *       and write its path in `image`.
 *
 *  Fields
 *    title     Project name.
 *    year      For example "2026". Leave "" to hide it.
 *    status    "Live", "In progress", "Finished"... Leave "" to hide it.
 *    summary   One sentence: what it is.
 *    problem   The problem it solves, or why you built it.
 *    solution  What you built and how. Name one decision you are proud of.
 *    tech      Technologies, most important first.
 *    image     Path to the screenshot. If the file is missing, the card shows
 *              a plain cover with the project's name instead.
 *    imageAlt  What the image shows, for people using a screen reader.
 *    links     Buttons, in order. The image also opens the first one.
 *    featured  true  = large card with image (best for your top 2 to 4)
 *              false = compact row under "More projects"
 * =============================================================================
 */

window.PROJECTS = [
  {
    title: "InternTrack",
    year: "2026",
    status: "Academic project",
    summary: "A web application for tracking internship applications, deadlines, interviews and progress, with separate student and coordinator views.",
    problem: "Students need one place to manage their applications, while coordinators need a way to monitor progress.",
    solution: "The AI-assisted coursework uses Flask routes and SQLite persistence, with UML diagrams to document the design. Its software testing report records 25 passing test cases, including boundary checks for 14-day reminders.",
    tech: ["Python", "Flask", "SQLite", "HTML", "CSS", "UML", "Software Testing"],
    image: "assets/projects/interntrack.svg",
    imageAlt: "Illustrated InternTrack workflow: students track applications and reminders; coordinators view progress, supported by Flask and SQLite",
    links: [
      { label: "Read case study", url: "interntrack.html" }
    ],
    featured: true
  },
  {
    title: "Heirloom",
    year: "2026",
    status: "",
    summary: "A turn-based roguelike in plain Java 21: five randomly generated floors, monsters with different behaviours and a final boss.",
    problem: "I wanted a project big enough to put object-oriented design to the test: many monsters, items and rules that all have to work together, turn after turn.",
    solution: "About 2,000 lines of Java with no runtime dependencies and strict MVC. The game model doesn't import a single Swing class, so 41 unit tests play whole games without opening a window. Dungeons are generated procedurally and can be reproduced from a seed.",
    tech: ["Java 21", "Swing", "Maven", "JUnit 5"],
    image: "assets/projects/heirloom.webp",
    imageAlt: "Heirloom in play: a pixel-art dungeon where the hero fights a skeleton, next to the stats and inventory panel",
    links: [
      { label: "Play original Heirloom", url: "heirloom/index.html" },
      { label: "Source code", url: "https://github.com/Lozaap/OOP-Heilroom" }
    ],
    featured: true
  },
  {
    title: "Off-Road Albacete",
    year: "2026",
    status: "Client project",
    summary: "The website of the Club Deportivo Off-Road de Albacete, a motorbike, quad and 4x4 club in Spain.",
    problem: "The club needed one place to announce its routes, show its activities and photos, and let riders sign up and become members.",
    solution: "A WordPress site organised around the club's sections: the next route with its date, distance and sign-up, activities, galleries, videos, partners and membership. Two custom plugins add the club's own features.",
    tech: ["WordPress", "PHP", "JavaScript", "Elementor"],
    image: "assets/projects/offroad-albacete.webp",
    imageAlt: "Illustration for Off-Road Albacete: a topographic map with a trail",
    links: [
      { label: "Visit site", url: "https://offroadalbacete.com" }
    ],
    featured: true
  }
];
