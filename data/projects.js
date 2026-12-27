/* The order here is also the order on the page. Put an illustration or
   screenshot in assets/projects. The first link opens from the image too.
   Set featured to false for a compact entry without an image. */
window.PROJECTS = [
  {
    title: "Heirloom",
    year: "2026",
    summary: "A turn-based game with five randomly generated floors. I separated the rules from the graphics so my 41 tests can play through dungeons without opening a window.",
    tech: ["Java 21", "Swing", "JUnit 5"],
    image: "assets/projects/crypt.png",
    imageAlt: "A torchlit dungeon with a sword and a stone arch",
    links: [
      { label: "Play Heirloom", url: "heirloom/index.html" },
      { label: "Mini game", url: "#crypt-run" },
      { label: "Code", url: "https://github.com/Lozaap/OOP-Heilroom" }
    ],
    featured: true
  },
  {
    title: "InternTrack",
    year: "2026",
    summary: "Keeping track of applications is part of my own internship search. For a university project, I built a web app that puts deadlines, interviews and reminders in one place.",
    tech: ["Python", "Flask", "SQLite"],
    image: "assets/projects/desk.png",
    imageAlt: "A laptop, a calendar and a cup of coffee at a desk by a window",
    links: [
      { label: "Read case study", url: "interntrack.html" }
    ],
    featured: true
  },
  {
    title: "Off-Road Albacete",
    year: "2026",
    summary: "A Spanish off-road club needed an easier way to organise rides. I built a site where the club can publish routes and riders can sign up or apply for membership.",
    tech: ["WordPress", "PHP", "JavaScript"],
    image: "assets/projects/trail.png",
    imageAlt: "An off-road vehicle on a mountain trail at sunset",
    links: [
      { label: "Visit website", url: "https://offroadalbacete.com/" }
    ],
    featured: true
  }
];
