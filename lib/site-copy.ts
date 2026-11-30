import type { SiteCopy } from "@/types/site";

export const SITE_COPY: SiteCopy = {
  nav: {
    home: "Home",
    about: "About Me",
    projects: "Projects",
    contact: "Contact",
    prototypes: "Prototypes",
  },
  home: {
    rolePrefix: "I am a",
    roles: [
      "Design Engineer",
      "UX Engineer",
      "Frontend Engineer",
    ],
    profileImages: [
      "/images/profile1.webp",
      "/images/profile2.webp",
      "/images/profile3.webp",
    ],
    name: "YongMin Kim",
    imageAlt: "Portrait image",
  },
  about: {
    title: "About Me",
    subtitle: "YongMin Kim, based in Seoul, South Korea.",
    chapters: [
      {
        id: "yonsei", year: "2020", date: "2020–2023", label: "Study",
        title: "Yonsei University", theme: "Where curiosity took shape.",
        beats: [
          { parts: [{ text: "I studied Computer Science at " }, { text: "Yonsei University", photo: true }, { text: "," }] },
          { parts: [{ text: "discovered " }, { text: "UX research", skills: ["UX research"] }, { text: " and " }, { text: "HCI principles", skills: ["HCI principles"] }, { text: " in a UX student club," }] },
          { parts: [{ text: "and joined an HCI lab as an undergraduate research intern." }] },
        ],
        image: "/images/about/yonsei-graduation.webp", imageAlt: "Graduation illustration at Yonsei University, tossing a cap beside the eagle monument",
        imageNote: "2020–2023, Yonsei University",
      },
      {
        id: "matey", year: "2023", date: "Jun–Sep 2023", label: "Build",
        title: "Matey · San Francisco", theme: "From conversations to a product.",
        beats: [
          { parts: [{ text: "After graduating, I went to " }, { text: "San Francisco", photo: true }, { text: " for a startup bootcamp," }] },
          { parts: [{ text: "where I designed and built a mobile app called Matey with " }, { text: "Figma", skills: ["Figma"] }, { text: " and " }, { text: "React Native", skills: ["React Native"] }, { text: "." }] },
          { parts: [{ text: "Away from the screen, I enjoyed " }, { text: "exploring beyond the city", photo: {
            image: "/images/profile2.webp", imageAlt: "Illustrated portrait hiking among granite peaks and pine trees",
            imageNote: "2023, California",
          } }, { text: "." }] },
        ],
        image: "/images/profile3.webp", imageAlt: "Illustrated group portrait on a rooftop",
        imageNote: "2023, San Francisco",
      },
      {
        id: "sellpath", year: "2024", date: "Feb 2024–Jan 2026", label: "Ship",
        title: "Sellpath", theme: "Building for the everyday.",
        beats: [
          { parts: [{ text: "I met the " }, { text: "Sellpath", photo: true }, { text: " team in the Bay Area," }] },
          { parts: [{ text: "then spent two years working remotely from Seoul owning the " }, { text: "frontend", skills: ["React", "Next.js", "TypeScript"] }, { text: ", including sales " }, { text: "calls and live transcription", skills: ["WebSocket", "WebRTC"] }, { text: "." }] },
        ],
        image: "/images/about/sellpath-team.webp", imageAlt: "Illustration of the Sellpath team together in a snowy mountain village",
        imageNote: "2024–2026, Sellpath",
      },
      {
        id: "now", year: "Now", date: "Today", label: "Explore",
        title: "Design Engineering", theme: "Bringing design and code closer.",
        beats: [
          { parts: [{ text: "Today", photo: true }, { text: ", I bring design and code closer together" }] },
          { parts: [{ text: "through interaction experiments with " }, { text: "WebGL", skills: ["WebGL"] }, { text: ", " }, { text: "Three.js", skills: ["Three.js"] }, { text: ", and " }, { text: "Motion", skills: ["Motion"] }, { text: "." }] },
          { lineBreak: true, parts: [
            { text: "With " },
            { text: "AI coding tools", skills: ["Claude Code", "Codex"], ai: true },
            { text: " and " },
            { text: "agent skills", skills: ["Superpowers", "AnimationDev"], ai: true },
            { text: ", I build across stacks without losing craft." },
          ] },
        ],
        image: "/images/profile1.webp", imageAlt: "Illustrated portrait on a boat",
        imageNote: "2026, Seoul",
      },
    ],
    techStack: [
      { label: "Claude Code", category: "ai", proficiency: "strong" },
      { label: "Codex", category: "ai", proficiency: "strong" },
      { label: "Superpowers", category: "ai", proficiency: "strong" },
      { label: "AnimationDev", category: "design", proficiency: "strong" },
    ],
  },
  projects: {
    title: "Projects",
    subtitle:
      "Selected work, my contributions, and the design decisions behind each project.",
    slidesLabel: "View as slides",
    workToggle: "Work Projects",
    sideToggle: "Side Projects",
    visitLabel: "Visit project",
  },
  contact: {
    title: "Contact",
    subtitle: "Feel free to reach out through any channel below.",
    email: "Email",
    linkedin: "LinkedIn",
    github: "GitHub",
    x: "X",
  },
  notFound: {
    code: "404",
    title: "Page not found",
    subtitle: "The page you’re looking for doesn’t exist or may have moved.",
    homeLink: "Go home",
    suggestionsLabel: "Or explore",
    sheetStatus: "Not found",
    alignedStatus: "On grid",
    alignedNote: "Still 404, but at least it’s on the grid.",
  },
};
