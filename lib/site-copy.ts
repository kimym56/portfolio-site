import type { SiteCopy } from "@/types/site";

export const SITE_COPY: SiteCopy = {
  nav: {
    home: "Home",
    about: "About Me",
    projects: "Projects",
    contact: "Contact",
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
          { parts: [{ text: "discovered " }, { text: "UX research", skills: ["UX research"] }, { text: " and " }, { text: "interaction design", skills: ["Interaction design"] }, { text: " through a UX club," }] },
          { parts: [{ text: "and joined the " }, { text: "HCI", skills: ["HCI"] }, { text: " lab, exploring how people interact through " }, { text: "data analysis", skills: ["Data analysis"] }, { text: "." }] },
        ],
        image: "/images/about/yonsei-graduation.webp", imageAlt: "Graduation illustration at Yonsei University, tossing a cap beside the eagle monument",
        imageNote: "2020–2023, Yonsei University",
      },
      {
        id: "matey", year: "2023", date: "Jun–Sep 2023", label: "Build",
        title: "Matey · San Francisco", theme: "From conversations to a product.",
        beats: [
          { parts: [{ text: "I went to " }, { text: "San Francisco", photo: true }, { text: " for a startup bootcamp," }] },
          { parts: [{ text: "where I designed and built Matey with " }, { text: "Figma", skills: ["Figma"] }, { text: " and " }, { text: "React Native", skills: ["React Native"] }, { text: "." }] },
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
          { parts: [{ text: "I joined " }, { text: "Sellpath", photo: true }, { text: " after meeting the team there," }] },
          { parts: [{ text: "working remotely from Seoul on " }, { text: "interfaces", skills: ["React", "Next.js", "TypeScript"] }, { text: " for " }, { text: "calls and live transcription", skills: ["WebSocket", "WebRTC"] }, { text: "." }] },
        ],
        image: "/images/about/sellpath-team.webp", imageAlt: "Illustration of the Sellpath team together in a snowy mountain village",
        imageNote: "2024–2026, Sellpath",
      },
      {
        id: "now", year: "Now", date: "Today", label: "Explore",
        title: "Design Engineering", theme: "Bringing design and code closer.",
        beats: [
          { parts: [{ text: "Today", photo: true }, { text: ", I explore ideas through " }, { text: "interaction experiments", skills: ["Interaction design"] }, { text: "," }] },
          { parts: [{ text: "using " }, { text: "WebGL", skills: ["WebGL"] }, { text: ", " }, { text: "Claude Code", skills: ["Claude Code"] }, { text: " and " }, { text: "Codex", skills: ["Codex"] }, { text: ", bringing design and code closer together." }] },
        ],
        image: "/images/profile1.webp", imageAlt: "Illustrated portrait on a boat",
        imageNote: "2026, Seoul",
      },
    ],
    techStack: [
      { label: "React", category: "frontend", proficiency: "strong" },
      { label: "Next.js", category: "frontend", proficiency: "strong" },
      { label: "TypeScript", category: "frontend", proficiency: "strong" },
      { label: "JavaScript", category: "frontend", proficiency: "strong" },
      { label: "MUI", category: "frontend", proficiency: "strong" },
      { label: "React Native", category: "frontend", proficiency: "soft" },
      { label: "WebGL", category: "frontend", proficiency: "soft" },
      { label: "Figma", category: "design", proficiency: "strong" },
      { label: "v0", category: "design", proficiency: "strong" },
      { label: "Design Systems", category: "design", proficiency: "soft" },
      { label: "Stitch", category: "design", proficiency: "soft" },
      { label: "Accessibility", category: "design", proficiency: "soft" },
      { label: "Claude Code", category: "ai", proficiency: "strong" },
      { label: "Codex", category: "ai", proficiency: "strong" },
      { label: "Gemini", category: "ai", proficiency: "strong" },
    ],
    paragraphs: [
      "I’m a developer interested in UX and HCI, and I care about building products that are both useful and intuitive.",
      "Recently, I’ve become especially interested in design engineering — the space between design and frontend development where interaction, visual detail, and implementation come together.",
      "I enjoy creating interfaces that are clear, usable, and creative.",
    ],
  },
  projects: {
    title: "Projects",
    subtitle:
      "Selected work and side projects with direct links to live products.",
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
  footer: {
    rights: "All rights reserved.",
  },
};
