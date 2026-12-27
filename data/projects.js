/* The order here is also the order on the page. Put an illustration or
   screenshot in assets/projects. The first link opens from the image too.
   Set featured to false for a compact entry without an image. */
window.PROJECTS = [
  {
    title: "Heirloom",
    year: "2026",
    summary: "Every run starts with a different dungeon. I used a seed to generate the map so I can go back to the exact room where a bug showed up.",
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
    summary: "I built the app I wanted for my own internship search. It keeps applications, interviews and deadlines together and reminds students when to follow up.",
    tech: ["Python", "Flask", "SQLite"],
    image: "assets/projects/desk.png",
    imageAlt: "A laptop, a calendar and a cup of coffee at a desk by a window",
    links: [
      { label: "How I built it", url: "interntrack.html" }
    ],
    featured: true
  },
  {
    title: "Off-Road Albacete",
    year: "2026",
    summary: "An off-road club in Spain wanted to manage its own rides. I built a WordPress plugin so organisers can publish routes and collect sign-ups themselves.",
    tech: ["WordPress", "PHP", "JavaScript"],
    image: "assets/projects/trail.png",
    imageAlt: "An off-road vehicle on a mountain trail at sunset",
    links: [
      { label: "Visit website", url: "https://offroadalbacete.com/" }
    ],
    featured: true
  }
];
