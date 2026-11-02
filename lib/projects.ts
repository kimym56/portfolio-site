import type { AboutTechStackItem, ProjectType } from "@/types/site";

export interface ProjectBehindStoryContent {
  titles: Record<"constraint" | "decision" | "reflection", string>;
  teaser: string;
  constraint: string;
  decision: string;
  reflection: string;
}

export interface ProjectDetailContent {
  summary: string;
  whatThisProjectIs: string;
  whatIFocusedOn: string;
  considerations: string;
  meta: string[];
}

export interface ProjectDetailSection {
  id: string;
  title: string;
  body?: string;
  reference?: string;
  implementation?: string;
}

interface ProjectReferenceImageMedia {
  type: "image";
  src: string;
  alt: string;
  label: string;
  width: number;
  height: number;
}

interface ProjectReferenceVideoMedia {
  type: "video";
  src: string;
  ariaLabel: string;
  label: string;
  width: number;
  height: number;
}

export type ProjectReferenceMedia =
  | ProjectReferenceImageMedia
  | ProjectReferenceVideoMedia;

interface ProjectImageMedia {
  type: "image";
  src: string;
  alt: string;
  label?: string;
  caption: string;
  width: number;
  height: number;
  referenceMedia?: ProjectReferenceMedia;
}

interface ProjectVideoMedia {
  type: "video";
  src: string;
  label: string;
  caption: string;
  width?: number;
  height?: number;
  referenceMedia?: ProjectReferenceMedia;
}

export type ProjectMediaItem = ProjectImageMedia | ProjectVideoMedia;

export interface ProjectItem {
  id: string;
  title: string;
  role: string;
  description: string;
  type: ProjectType;
  url: string;
  stack: AboutTechStackItem[];
  media?: ProjectMediaItem[];
  mediaStartSide?: "left" | "right";
  detailSections?: ProjectDetailSection[];
  behindStory?: ProjectBehindStoryContent;
  details: ProjectDetailContent;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: "sellpath",
    title: "Sellpath",
    behindStory: {
      titles: {
        constraint: "Context during a live conversation",
        decision: "Keeping the workflow together",
        reflection: "Designing for attention",
      },
      teaser: "Making room for customer context while a conversation is still happening.",
      constraint: "The Activity Modal brings customer context into an active sales conversation. Analytics, chat, calls, transcription, and reply suggestions share the same working environment, so the interface has to make dense information readable while updates continue to arrive.",
      decision: "My frontend work focused on the Activity Modal and related workflow surfaces, including engagement and sentiment visualization, chat, and real-time communication. Responsive structure and state updates were part of the same problem: keeping useful context available during the conversation.",
      reflection: "The central design tension is attention. Customer information has to be easy to consult without competing with the live exchange. That is the connection between the layout work and the WebSocket, WebRTC, and speech-to-text behavior described in this project.",
    },
    role: "Frontend Engineer",
    description:
      "Contributed frontend work for an AI agent-based CRM and sales platform serving the U.S. market.",
    type: "work",
    url: "https://www.sellpath.ai",
    stack: [
      { label: "Next.js", category: "frontend", proficiency: "strong" },
      { label: "React", category: "frontend", proficiency: "strong" },
      { label: "TypeScript", category: "frontend", proficiency: "strong" },
      { label: "OpenAI API", category: "ai", proficiency: "strong" },
      { label: "WebSocket", category: "frontend", proficiency: "soft" },
      { label: "WebRTC", category: "frontend", proficiency: "soft" },
    ],
    media: [
      {
        type: "image",
        src: "/images/projects/sellpath_main.png",
        alt: "Sellpath sales dashboard screenshot",
        caption: "Sales dashboard",
        width: 1641,
        height: 865,
      },
      {
        type: "image",
        src: "/images/projects/sellpath_detail1.png",
        alt: "Sellpath Activity Modal customer analytics screenshot",
        caption: "Activity Modal analytics",
        width: 1161,
        height: 846,
      },
      {
        type: "image",
        src: "/images/projects/sellpath_detail2.png",
        alt: "Sellpath Activity Modal chat UI screenshot",
        caption: "Chat UI",
        width: 495,
        height: 846,
      },
    ],
    details: {
      summary:
        "Built production-facing frontend surfaces for a sales platform that brings CRM context, real-time communication, and AI-assisted workflows into one working environment.",
      whatThisProjectIs:
        "Sellpath is an AI agent-based CRM and sales platform for U.S. sales teams. The product combines sales dashboards, CRM-integrated tables, and an Activity Modal that helps teams understand customer context while they communicate.",
      whatIFocusedOn:
        "Focused on the Activity Modal and related sales workflow surfaces, including customer context summaries, engagement and sentiment visualization, chat UI, real-time calls, transcription, and AI agent-powered reply suggestions.",
      considerations:
        "The core frontend challenge was making dense sales context readable during live communication. I worked around responsive modal structure, real-time state updates, WebSocket and WebRTC behavior, and OpenAI API-based speech-to-text flows while keeping the experience fast enough for active sales work.",
      meta: [
        "Type: Work Project",
        "Role: Frontend Engineer",
        "Stack: Next.js, React, TypeScript, OpenAI API, WebSocket, WebRTC",
      ],
    },
  },
  {
    id: "mimesis",
    title: "Mimesis",
    behindStory: {
      titles: {
        constraint: "Translating motion into the browser",
        decision: "Choosing the right tools",
        reflection: "Working with the platform",
      },
      teaser: "Recreating a reference means deciding what its behavior should become on the web.",
      constraint: "The references span page curls, expressive typography, and audio-driven particles. Each has its own interaction and rendering requirements, so translating their visual character into the browser involves more than reproducing a single animation timeline.",
      decision: "I used R3F for the page-curl and wiper studies, browser audio analysis for the particle study, and Framer Motion for staggered text. The implementations also introduce ways to explore the behavior, including draggable corners and editable text with click-driven previews.",
      reflection: "These studies connect visual fidelity with the capabilities of the platform. The audio example makes that relationship concrete: its particles respond to analyzed browser output rather than directly extracted YouTube audio. The reference guides the result, while browser behavior shapes the implementation.",
    },
    role: "Design Engineer",
    description:
      "A creative coding project that recreates interactive UIs and extends them through web technologies.",
    type: "side",
    url: "https://ymkim-mimesis.vercel.app",
    stack: [
      { label: "Next.js", category: "frontend", proficiency: "strong" },
      { label: "React", category: "frontend", proficiency: "strong" },
      { label: "TypeScript", category: "frontend", proficiency: "strong" },
      { label: "Vite", category: "frontend", proficiency: "soft" },
      { label: "R3F", category: "frontend", proficiency: "strong" },
      { label: "Three.js", category: "frontend", proficiency: "strong" },
      { label: "Framer Motion", category: "design", proficiency: "strong" },
      { label: "Realtime BPM", category: "frontend", proficiency: "soft" },
    ],
    media: [
      {
        type: "video",
        src: "/videos/projects/mimesis_page_curl_mimesis.mp4",
        label: "My Mimesis iOS Page Curl Effect implementation preview",
        caption: "iOS Page Curl Effect",
        width: 548,
        height: 548,
        referenceMedia: {
          type: "video",
          src: "/videos/projects/mimesis_page_curl_original.mp4",
          ariaLabel: "Original iOS Page Curl Effect reference preview",
          label: "Original",
          width: 548,
          height: 548,
        },
      },
      {
        type: "video",
        src: "/videos/projects/mimesis_wiper_typography_mimesis.mp4",
        label: "My Mimesis Wiper Typography implementation preview",
        caption: "Wiper Typography",
        width: 548,
        height: 548,
        referenceMedia: {
          type: "video",
          src: "/videos/projects/mimesis_wiper_typography_original.mp4",
          ariaLabel: "Original Wiper Typography reference preview",
          label: "Original",
          width: 548,
          height: 548,
        },
      },
      {
        type: "video",
        src: "/videos/projects/mimesis_black_white_circle_mimesis.mp4",
        label: "My Mimesis Black & White Circle implementation preview",
        caption: "Black & White Circle",
        width: 548,
        height: 548,
        referenceMedia: {
          type: "video",
          src: "/videos/projects/mimesis_black_white_circle_original.mp4",
          ariaLabel: "Original Black & White Circle reference preview",
          label: "Original",
          width: 548,
          height: 548,
        },
      },
      {
        type: "video",
        src: "/videos/projects/mimesis_staggered_text_mimesis.mp4",
        label: "My Mimesis Staggered Text implementation preview",
        caption: "Staggered Text",
        width: 548,
        height: 548,
        referenceMedia: {
          type: "video",
          src: "/videos/projects/mimesis_staggered_text_original.mp4",
          ariaLabel: "Original Staggered Text reference preview",
          label: "Original",
          width: 548,
          height: 548,
        },
      },
    ],
    mediaStartSide: "left",
    detailSections: [
      {
        id: "ios-page-curl-effect",
        title: "iOS Page Curl Effect",
        reference:
          "Reference inspiration from the Page Curl effect used in iBooks and Apple Maps, with Minsang Choi's Metal shader work as the visual benchmark.",
        implementation:
          "My Mimesis implementation rebuilds the corner-peel interaction in R3F from a SwiftUI reference, with draggable page corners and a reverse-side reveal.",
      },
      {
        id: "wiper-typography",
        title: "Wiper Typography",
        reference:
          "Reference inspiration from Jongmin Kim's FFF typography experiment, where a wiper reveals and transforms type in real time.",
        implementation:
          "My Mimesis implementation recreates the interaction in R3F by combining the original HTML/CSS behavior with a Tesla 3D model and a driver-view wiper scene.",
      },
      {
        id: "black-white-circle",
        title: "Black & White Circle",
        reference:
          "Reference inspiration from SABUM's Yin and Yang Dynamics project, which connects sound to black-and-white particle motion.",
        implementation:
          "My Mimesis implementation analyzes the browser's audio output instead of extracting YouTube audio directly, then drives the particle motion in real time.",
      },
      {
        id: "staggered-text",
        title: "Staggered Text",
        reference:
          "Reference inspiration from Rauno Freiberg's staggered text interaction with a soft 3D feel.",
        implementation:
          "My Mimesis implementation recreates the motion with Framer Motion, supporting user text input and click-driven previews that make the staggered motion easier to test and tune.",
      },
    ],
    details: {
      summary:
        "A study of interaction fidelity, 3D rendering, audio-driven motion, and expressive text animation on the web.",
      whatThisProjectIs:
        "Mimesis is a side project focused on recreating interactive UI and creative digital works, then extending them through React, R3F, Three.js, Framer Motion, and browser APIs.",
      whatIFocusedOn:
        "Focused on four interaction studies: an iOS-style Page Curl effect rebuilt in R3F, Wiper Typography with a Tesla 3D model, Black & White Circle with browser audio analysis, and Staggered Text with click-driven Framer Motion previews.",
      considerations:
        "Each recreation needed a balance between the reference interaction and what the browser can reliably support. The work involved drag behavior, 3D scene composition, real-time audio analysis without direct YouTube extraction, motion timing, and keeping demos responsive enough to feel immediate.",
      meta: [
        "Type: Side Project",
        "Role: Design Engineer",
        "Stack: Next.js, React, TypeScript, Vite, R3F, Three.js, Framer Motion",
      ],
    },
  },
  {
    id: "dsskills",
    title: "DSSkills",
    behindStory: {
      titles: {
        constraint: "Making generated UI inspectable",
        decision: "From selection to preview",
        reflection: "Generation needs evaluation",
      },
      teaser: "A generated component needs a workflow that makes the result easy to inspect.",
      constraint: "The playground combines a component choice, agent-skill selection, and generated output. Users need enough context to choose the skills they want and enough visibility afterward to judge whether the generated component is useful for their design-system work.",
      decision: "I connected skill descriptions and GitHub star counts with the selection flow, then paired generation with an instant preview, visible code, and persistent history. The workflow keeps selection, inspection, comparison, and reuse within the same environment.",
      reflection: "The important connection is between generation and evaluation. A preview exposes the interface, code exposes the output, and history supports comparison. Together, those surfaces make the generated result something users can inspect and apply, rather than an answer they have to accept without context.",
    },
    role: "Fullstack Engineer",
    description:
      "A playground for applying trending agent skills to design system components and previewing the generated output.",
    type: "side",
    url: "https://ymkim-dsskills.vercel.app",
    stack: [
      { label: "Next.js", category: "frontend", proficiency: "strong" },
      { label: "React", category: "frontend", proficiency: "strong" },
      { label: "TypeScript", category: "frontend", proficiency: "strong" },
      { label: "OpenAI API", category: "ai", proficiency: "strong" },
      { label: "PostgreSQL", category: "frontend", proficiency: "soft" },
      { label: "Prisma", category: "frontend", proficiency: "soft" },
      { label: "Tailwind CSS", category: "design", proficiency: "strong" },
    ],
    media: [
      {
        type: "image",
        src: "/images/projects/dsskills_main.png",
        alt: "DSSkills project overview screenshot",
        caption: "Generation playground",
        width: 1097,
        height: 811,
      },
      {
        type: "image",
        src: "/images/projects/dsskills_detail1.png",
        alt: "DSSkills agent skill selection screenshot",
        caption: "Agent skill selection",
        width: 646,
        height: 505,
      },
      {
        type: "image",
        src: "/images/projects/dsskills_detail2.png",
        alt: "DSSkills component preview and code output screenshot",
        caption: "Preview and code output",
        width: 971,
        height: 651,
      },
    ],
    details: {
      summary:
        "A design-system generation sandbox where users choose a component, apply UI-focused agent skills, preview the result, and copy the generated code.",
      whatThisProjectIs:
        "DSSkills explores how agent skills can support design system work. It fetches skill descriptions and GitHub star counts, then lets users choose both the target component and the skills to apply before generation.",
      whatIFocusedOn:
        "Focused on the component-generation flow: skill selection, OpenAI API-powered output generation, instant preview, history review, and code output that can be reused directly.",
      considerations:
        "The product needed to make AI generation inspectable rather than opaque. I emphasized skill context before selection, instant preview after generation, persistent history for comparison, and code visibility so users can evaluate and apply results without leaving the workflow.",
      meta: [
        "Type: Side Project",
        "Role: Fullstack Engineer",
        "Stack: Next.js, React, TypeScript, OpenAI API, PostgreSQL, Prisma, Tailwind CSS",
      ],
    },
  },
  {
    id: "website",
    title: "Website",
    behindStory: {
      titles: {
        constraint: "Room to scan, room to explore",
        decision: "Motion that supports reading",
        reflection: "Letting the story evolve",
      },
      teaser: "The portfolio itself is a study in how much motion a clear story needs.",
      constraint: "The site brings together an introduction, experience, project filtering, and detailed case studies. It needs to support quick scanning while leaving room for closer reading, with navigation and transitions that keep the relationship between those views clear.",
      decision: "I focused on information hierarchy, compact project cards, editorial detail layouts, and reusable content structures. Motion supports orientation between views, while separating project copy from UI components makes the portfolio easier to update as the work changes.",
      reflection: "The same balance appears throughout the site: enough detail to communicate the work, with a clear path through it. Keeping content and interaction concerns separate supports that balance, because the story can evolve without requiring a new interaction for every edit.",
    },
    role: "Frontend Engineer",
    description:
      "A personal portfolio site focused on clear hierarchy, restrained motion, and project storytelling.",
    type: "side",
    url: "https://ymkim-portfolio.vercel.app",
    stack: [
      { label: "Next.js", category: "frontend", proficiency: "strong" },
      { label: "TypeScript", category: "frontend", proficiency: "strong" },
      { label: "React", category: "frontend", proficiency: "strong" },
      { label: "Framer Motion", category: "design", proficiency: "strong" },
      { label: "CSS Modules", category: "design", proficiency: "soft" },
    ],
    details: {
      summary:
        "A focused portfolio site for presenting experience, technical range, and selected projects through direct navigation and polished transitions.",
      whatThisProjectIs:
        "Website is the portfolio product itself. It organizes a concise home introduction, about copy, project filtering, editorial project detail views, and contact information into a small English-only site.",
      whatIFocusedOn:
        "Focused on information hierarchy, page transitions, scroll-driven home hero rotation, card density, project filtering, and reusable content structures that make future portfolio updates straightforward.",
      considerations:
        "The site prioritizes fast scanning and low-friction navigation. I tuned motion to support orientation rather than decoration, kept project cards compact, and separated project copy from UI components so content changes can happen without touching interaction logic.",
      meta: [
        "Type: Side Project",
        "Role: Frontend Engineer",
        "Stack: Next.js, TypeScript, React, Framer Motion, CSS Modules",
      ],
    },
  },
];
