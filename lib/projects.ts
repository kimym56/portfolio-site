import type { AboutTechStackItem, ProjectType } from "@/types/site";

export interface ProjectPerspectiveContent {
  title: string;
  body: string;
  devFeature?: string;
  image?: Pick<ProjectImageMedia, "src" | "lightSrc" | "alt" | "caption" | "width" | "height">;
}

export interface ProjectPerspectiveSection extends ProjectPerspectiveContent {
  subsections?: ProjectPerspectiveContent[];
}

export interface ProjectDetailContent {
  summary: string;
  mobileSummary?: string;
  whatThisProjectIs: string;
  whatIFocusedOn: string;
  implementation: string;
  meta: string[];
}

export interface ProjectReferenceLink {
  label: string;
  url: string;
}

export interface ProjectDetailSection {
  id: string;
  title: string;
  body?: string;
  reference?: string;
  implementation?: string;
  referencePrefix?: string;
  referenceLinks?: ProjectReferenceLink[];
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
  lightSrc?: string;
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
  urlLabel?: string;
  urlNote?: string;
  stack: AboutTechStackItem[];
  media?: ProjectMediaItem[];
  mediaStartSide?: "left" | "right";
  detailSections?: ProjectDetailSection[];
  uxPerspective?: ProjectPerspectiveSection[];
  details: ProjectDetailContent;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: "sellpath",
    title: "Sellpath",
    uxPerspective: [
      {
        title: "Keeping the dashboard steady on repeat visits",
        body:
          "Salespeople open the dashboard in the morning and return to it throughout the day. If the page resets to gray loading boxes every time they come back, or reloads nearby cards when they change a time range, it feels slower than it is. I cached recent numbers locally so they appear right away and dim slightly while fresh data loads, with a manual Refresh button when needed. Keeping the Day/Week/Month toggle scoped to the performance card and loading lower charts on scroll leaves the rest of the page steady. Each card also includes an Ask Caddy button that sends its numbers straight to chat without retyping.",
        // Related sellpath/ui commits: 53d6ef017 (#785), 2e20711a7 (#795), e58717957 (#930), 85b36b639 (#1620), d7657a926 (#1726), f56599fcf (#1736).
        image: {
          src: "/images/projects/sellpath-dashboard-steady-dark.svg",
          lightSrc: "/images/projects/sellpath-dashboard-steady.svg",
          alt: "Before and after dashboard diagram contrasting global skeleton flashes and reloading siblings against cached numbers dimmed while updating, a local Day/Week/Month toggle, steady and deferred siblings, and an Ask Caddy button",
          caption: "Before and after: cached numbers stay readable while updating, local filters leave nearby cards alone, and Ask Caddy sends card data to chat.",
          width: 850,
          height: 600,
        },
      },
      {
        title: "Switching work modes without dropping the live call",
        body:
          "During a live call, salespeople often need to check account research, files, tasks, or email. Navigating to separate pages closes the call view and hides the live transcript right when the buyer is talking. I wired the top mode bar to swap only the left pane and its toolbar optimistically while keeping the customer header, WebRTC call session, and right-hand conversation open. If the backend update fails, the mode rolls back cleanly. Keeping the call UI mounted across modes uses more memory, but lets users switch tasks mid-call without interrupting the conversation.",
        image: {
          src: "/images/projects/sellpath-activity-modes-dark.svg",
          lightSrc: "/images/projects/sellpath-activity-modes.svg",
          alt: "Before and after diagram contrasting leaving the Call modal for a separate Research page against switching Call and Research inside one Activity Modal while the customer header, live call, and right-hand Conversation stay open",
          caption: "Before and after: only the left pane swaps across Call, Email, Research, Files, and Task while the live call stays open.",
          width: 850,
          height: 600,
        },
      },
      {
        title: "Keeping live AI coaching out of the way until needed",
        body:
          "Expanding multi-line AI suggestions beneath every customer message pushes the live transcript off-screen while the salesperson is still listening. I kept messages compact by default, showing only a small C badge beside the bubble when coaching is available. Clicking it expands suggested replies inline, opening a card brings up the full coaching panel beside the feed, and switching to Highlights filters down to coached messages only. Picking a reply inserts it into Talk to Caddy as an editable draft instead of sending it automatically. It takes one extra click during a fast call, but keeps the transcript easy to follow.",
        image: {
          src: "/images/projects/sellpath-chat-coaching-dark.svg",
          lightSrc: "/images/projects/sellpath-chat-coaching.svg",
          alt: "Before and after diagram contrasting auto-expanded AI coaching cards burying the live transcript against compact bubbles with small C badges that expand a suggested reply on click and insert an editable draft into Talk to Caddy",
          caption: "Before and after: small C badges keep the live transcript readable while Highlights and editable draft replies stay one click away.",
          width: 850,
          height: 600,
        },
      },
      {
        title: "Supporting both drag-and-drop and menu stage moves",
        body:
          "Dragging deal cards across a wide horizontal pipeline breaks down quickly when previews jump to the cursor corner, drop targets land in the wrong slot, or keyboard and trackpad users get stuck. Using Pragmatic Drag-and-Drop, I dimmed the source card, kept the native drag preview anchored to the exact grab point, added a clear drop indicator with horizontal edge auto-scroll, and wired Move to Stage items in each card’s menu to the same board handler. That way, every stage change works the same whether someone drags a card or uses the menu.",
        // Related sellpath/ui components: KanbanBoard/board.tsx, KanbanBoard/card.tsx.
        image: {
          src: "/images/projects/sellpath-pipeline-dnd-dark.svg",
          lightSrc: "/images/projects/sellpath-pipeline-dnd.svg",
          alt: "Two-column diagram showing direct drag-and-drop with a dimmed source card, anchored preview, drop indicator, and edge auto-scroll on the left versus the card menu triggering the same stage move on the right",
          caption: "Drag-and-drop and menu moves: native drag previews and Move-to-Stage menus use the same board handler.",
          width: 850,
          height: 600,
        },
      },
    ],
    detailSections: [
      {
        id: "dashboard",
        title: "Dashboard",
        body:
          "The dashboard is the salesperson’s starting point for the day. It brings performance, a morning overview, pipeline health, and recent activity into one view so users can check priorities before opening a specific customer activity.",
      },
      {
        id: "activity-modal",
        title: "Activity Modal",
        body:
          "The Activity Modal is the main workspace for a customer call or follow-up. It combines CRM details and call context with summaries, engagement and sentiment data, and the live conversation, so salespeople can prepare, follow the call, and review notes in one place.",
      },
      {
        id: "chat-ui",
        title: "Chat UI",
        body:
          "The chat UI combines call transcription, messages, and AI reply suggestions in one conversation view. Speaker labels and timestamps mark each message, while Highlights and Voice Notes make it easier to jump back to key moments. Suggested replies appear right next to the message they respond to.",
      },
      {
        id: "sales-pipeline-kanban",
        title: "Sales Pipeline Kanban",
        body:
          "The Sales Pipeline board lets salespeople organize active deals across customizable stages, filter by Top Deal or High Value, and inspect deal details in a slide-over panel. Cards can be dragged across columns or moved from each card’s action menu.",
      },
      {
        id: "project-meta",
        title: "Project facts",
        body:
          "Team product for the U.S. sales market. Frontend Engineer, Feb 2024–Jan 2026. Scope: dashboard and task interfaces, Activity Modal, chat, and live-call UI. Sellpath is now Worksine, and the linked service has changed since I left.",
      },
    ],
    role: "Frontend Engineer",
    description:
      "An AI agent-based CRM and sales platform for U.S. sales teams. I built interfaces for customer context and live communication.",
    type: "work",
    url: "https://worksine.com/",
    urlLabel: "sellpath.ai",
    urlNote: "Now Worksine; service and UI changed after I left.",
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
        lightSrc: "/images/projects/sellpath_main_light.png",
        alt: "Sellpath sales dashboard screenshot",
        caption: "Sales dashboard",
        width: 1918,
        height: 931,
      },
      {
        type: "image",
        src: "/images/projects/sellpath_detail1.png",
        lightSrc: "/images/projects/sellpath_detail1_light.png",
        alt: "Sellpath Activity Modal customer summary and conversation screenshot",
        caption: "Activity Modal summary and conversation",
        width: 1655,
        height: 871,
      },
      {
        type: "image",
        src: "/images/projects/sellpath_detail2.png",
        lightSrc: "/images/projects/sellpath_detail2_light.png",
        alt: "Sellpath Activity Modal chat UI screenshot",
        caption: "Chat UI",
        width: 497,
        height: 802,
      },
      {
        type: "image",
        src: "/images/projects/sellpath-pipeline-kanban.png",
        lightSrc: "/images/projects/sellpath-pipeline-kanban-light.png",
        alt: "Sellpath Sales Pipeline Kanban board showing Discovery, Proposal, Negotiation, and Closed Won columns with deal cards, values, close quarters, win probabilities, and status tags",
        caption: "Sales Pipeline Kanban",
        width: 2720,
        height: 1412,
      },
    ],
    details: {
      summary:
        "Helping salespeople keep customer context in view during a call. As a Frontend Engineer at Sellpath (Feb 2024–Jan 2026), I built dashboard, chat, and live-call interfaces with the product team, connecting CRM information, transcription, and AI assistance in the Activity Modal.",
      mobileSummary: "Helping salespeople keep customer context in view during a call.",
      whatThisProjectIs:
        "Sellpath brings customer records, sales activity, and communication into one workspace for U.S. sales teams. The Activity Modal places engagement and sentiment information alongside the live conversation.",
      whatIFocusedOn:
        "As a frontend engineer, I worked on the Activity Modal and related sales surfaces: customer summaries, analytics, chat, calls, transcription, and AI reply suggestions. The main interface constraint was fitting this information around an ongoing conversation at different screen sizes.",
      implementation:
        "My contribution included responsive modal layouts and frontend state for live communication, connecting WebSocket updates, WebRTC calls, and OpenAI API-based transcription across the dashboard, analytics, and chat views.",
      meta: [
        "Context: Team product, U.S. sales market",
        "Role: Frontend Engineer",
        "Period: Feb 2024–Jan 2026",
        "Scope: Activity Modal and related sales interfaces",
      ],
    },
  },
  {
    id: "mimesis",
    title: "Mimesis",
    uxPerspective: [
      {
        title: "Making the page respond to a dragged corner",
        body:
          "A page curl needs to show both what is moving and what sits underneath it. I rebuilt the corner-peel interaction in R3F, connecting draggable corners to page deformation and a reverse-side reveal. A preset animation could mimic the shape, but tying the curl directly to pointer input makes the page itself feel tangible. The paired recordings compare the motion against the original reference, and the live demo lets visitors try the drag gesture directly.",
      },
      {
        title: "Giving the typography reveal a spatial setting",
        body:
          "In the wiper reference, the motion reads clearly because the lettering changes as the blade passes over it. I recreated that relationship in R3F and placed it inside a 3D Tesla model viewed from the driver’s seat. While a flat HTML/CSS version would need less setup, framing the reveal through a windshield gives the wiper motion a familiar physical context while keeping the focus on the type.",
      },
    ],
    role: "Design Engineer",
    description:
      "Four browser interaction studies exploring page gestures, 3D typography, audio-driven particles, and editable text animation.",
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
        body:
          "I built Mimesis as four browser interaction studies, adapting reference work through page geometry, a 3D scene, audio analysis, and text animation. The delivered experiments and paired recordings show my implementations alongside the originals. The first study explores how a page responds to a dragged corner.",
        reference:
          "Reference: the Page Curl interaction in iBooks and Apple Maps, with Minsang Choi’s Metal shader study as the visual benchmark.",
        implementation:
          "My Mimesis implementation uses R3F for draggable corners, page deformation, and a reverse-side reveal, translating the SwiftUI reference into a browser experiment.",
      },
      {
        id: "wiper-typography",
        title: "Wiper Typography",
        reference:
          "Reference: Jongmin Kim’s FFF typography experiment, where a wiper reveals and transforms type as it moves.",
        implementation:
          "My Mimesis implementation adapts the HTML/CSS reference to R3F, placing the wiper and type in a Tesla 3D model viewed from the driver’s seat.",
      },
      {
        id: "black-white-circle",
        title: "Black & White Circle",
        reference:
          "Reference inspiration: SABUM’s Yin and Yang Dynamics, which connects sound with black-and-white particle motion.",
        implementation:
          "My Mimesis implementation drives particle motion from browser audio analysis rather than direct YouTube audio extraction. The experiment depends on the audio the browser makes available; the recording shows one captured response.",
      },
      {
        id: "staggered-text",
        title: "Staggered Text",
        reference:
          "Reference: Rauno Freiberg’s staggered text interaction, with sequential movement and a soft 3D appearance.",
        implementation:
          "My Mimesis implementation uses Framer Motion with editable text and click-triggered previews. Visitors can repeat the transition with different words to inspect timing and readability; the recording shows one example.",
      },
    ],
    details: {
      summary:
        "Rebuilding interactive references to study how gestures, scenes, sound, and timing translate to the web. Each experiment pairs the original with my browser implementation.",
      whatThisProjectIs:
        "Mimesis is a collection of four browser experiments for exploring interaction design through code. The reference work establishes a behavior to study; each implementation adapts it to web tools and adds a way to explore the effect.",
      whatIFocusedOn:
        "I built the Page Curl, Wiper Typography, Black & White Circle, and Staggered Text experiments. My work covers draggable page geometry, a driver-view 3D scene, browser audio analysis, and editable, click-triggered text previews.",
      implementation:
        "The project brings together four browser experiments with side-by-side recordings against the originals. R3F and Three.js handle the page geometry and 3D scene, browser audio analysis drives the particle motion, and Framer Motion sequences the staggered text.",
      meta: [
        "Context: Independent interaction studies",
        "Role: Design Engineer",
        "Status: Browser experiments",
        "Evidence: Four paired reference and implementation recordings",
      ],
    },
  },
  {
    id: "dsskills",
    title: "DSSkills",
    uxPerspective: [
      {
        title: "Making generated output inspectable",
        body:
          "A skill description can explain its rules, but it doesn’t show how a generated component will actually look or behave. I connected component and skill selection to OpenAI API generation and paired the code output with a live preview. Showing only the code would have been simpler, but putting the rendered component beside the source makes it much easier to judge the result before using it.",
      },
      {
        title: "Keeping earlier generations available for comparison",
        body:
          "Trying out different skills produces variations worth comparing. I used PostgreSQL with Prisma to save generation history so earlier runs stay available beyond the current preview. Keeping results only in memory would have avoided database work, but saving past attempts makes it easy to revisit and compare how different skills shape the same component.",
      },
    ],
    role: "Fullstack Engineer",
    description:
      "A playground where developers apply agent skills to UI components, inspect the generated preview and code, and revisit earlier attempts.",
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
        "A component-generation playground that connects choosing agent skills with inspecting the result. I built the flow from skill selection to preview, code output, and saved history.",
      whatThisProjectIs:
        "DSSkills lets developers explore how UI-focused agent skills affect generated design system components. Users choose a component and the guidance to apply, then inspect the resulting interface and code before reusing it.",
      whatIFocusedOn:
        "I built the application across the frontend and persistence layer: skill descriptions and GitHub star counts, selection, OpenAI API generation, instant preview, reusable code output, and history. The central constraint is that generated output still needs inspection before it belongs in someone’s project.",
      implementation:
        "Built with Next.js, the playground combines component generation, an instant preview, and copy-ready code output, with PostgreSQL and Prisma storing past runs for comparison.",
      meta: [
        "Context: Independent component-generation playground",
        "Role: Fullstack Engineer",
        "Status: Web playground",
        "Scope: Selection, generation, preview, code, and history",
      ],
    },
  },
  {
    id: "website",
    title: "Website",
    uxPerspective: [
      {
        title: "Keeping the intro calm until you interact",
        body:
          "In early versions, all four interactive words were colored from the start and opened floating cards that covered neighboring lines. It made the paragraph look noisy before you even read it. I toned down the default state and kept every hover, click, and drag interaction inside the bounds of the word itself so the surrounding text never shifts. I also shortened the first title change from 5 seconds to 2 seconds so visitors notice it before moving on. For the portrait, loading 173 full-frame WebP images took 9.2 MB, so I switched to rendering one base image and swapping only the 181×221 eye region from four sprite sheets (2.07 MB).",
        devFeature:
          "Dev tool · Shows a 2s/5s role timer above the greeting and a face-tracking overlay for the 12 gaze sectors and active eye patch.",
        image: {
          src: "/images/projects/website-home-interaction-drawing-dark.svg",
          lightSrc: "/images/projects/website-home-interaction-drawing.svg",
          alt: "Diagram comparing floating popovers with inline word interactions, the 2-second first title change, and 181 by 221 eye-patch sprite sheets",
          caption:
            "Home details · inline word interactions, a 2s first title flip, and eye-patch sprite sheets.",
          width: 850,
          height: 650,
        },
      },
      {
        title: "Pacing the story around reading speed",
        body:
          "On About Me, words fade in at 200 words per minute (300ms per word, slightly slower than the 238 WPM adult average from Marc Brysbaert’s study), controlled by dedicated Pause/Resume, 2× speed, and Skip buttons instead of pausing on any click. When the text reaches an underlined skill, that phrase finishes fading in before a matching tag arcs down into the stack below, so the animation follows your reading instead of jumping ahead of it. In the final AI workflow chapter, earlier skills soften into a subtle blur; once auto-reading finishes, hovering over that blurred stack (or tapping on touch devices) brings it cleanly back into focus. For the companion photos, I moved away from zoom effects that felt tiring on the eyes and built a 1:1 feathered rack-focus transition—gently blurring and feathering the edges as the outgoing photo fades while the incoming frame resolves into focus.",
        devFeature:
          "Dev tool · Adds a playback-speed control (0.1×–4×) on About Me to inspect reading cadence and feathered rack-focus photo transitions.",
        image: {
          src: "/images/projects/website-about-reading-drawing-dark.svg",
          lightSrc: "/images/projects/website-about-reading-drawing.svg",
          alt: "Diagram showing 200 WPM word fade, skill tags flying into the stack after each term is read, and 1:1 edge-feathered photo transitions",
          caption:
            "About Me pacing · 200 WPM word fade, skill tags that drop in as you read, and 1:1 feathered rack-focus photo transitions.",
          width: 850,
          height: 650,
        },
      },
      {
        title: "Lining up two sheets without text colliding",
        body:
          "I wanted each project page to separate what I built from why I built it that way, inspired by translucent vellum overlays. On desktop, both sheets share a CSS subgrid so each overview section and its matching design note line up row by row. When you stack the sheets together, each block lands in reserved vertical space instead of colliding with text on the other layer. I also softened the 600ms slide curve and waited 250ms after the paper settles before bringing the back-sheet text forward, so the shift feels unhurried and stays easy to read.",
        devFeature:
          "Dev tool · Opens a Paper controls panel on Projects to adjust transition speed, stacked readability, and paper texture sliders.",
        image: {
          src: "/images/projects/website-paper-architecture-drawing-dark.svg",
          lightSrc: "/images/projects/website-paper-architecture-drawing.svg",
          alt: "Plan of the Projects layout showing two sheets sharing desktop CSS subgrid rows and the bottom-right stacking toggle",
          caption:
            "Two-sheet layout · shared subgrid rows keep the overview and design-decision sheets aligned when split or stacked.",
          width: 850,
          height: 645,
        },
      },
      {
        title: "Keeping navigation steady and theme switches smooth",
        body:
          "When you switch themes, an 800ms View Transition sends the sun setting bottom-left while the moon rises bottom-right, expanding a monotonic circular mask fast enough that screen corners never clip. View Transition names bind only to the active toggle—in the header on desktop or inside the mobile menu when open—and WebKit falls back to an instant switch inside the open modal so the page behind never flashes through. On mobile, the menu unfolds as an Apple-style full-viewport curtain with a two-phase hamburger-to-X morph, a frosted backdrop, and staggered links that glide down on open and exit bottom-up on close; pointer opens focus the dialog itself to avoid a stray outline on the signature logo, while keyboard opens move focus straight to Close. In the header, nav links reserve their bold width so hovering never nudges neighbors, an 8px scroll deadband ignores trackpad jitter while keyboard focus immediately reveals the bar, and entrance animations run once per session so switching pages stays immediate.",
        devFeature:
          "Dev tool · Adds a theme-transition tuner in the header (duration, easing, and playback speed) along with the 12-column grid overlay.",
        image: {
          src: "/images/projects/website-theme-orbit-drawing-dark.svg",
          lightSrc: "/images/projects/website-theme-orbit-drawing.svg",
          alt: "Diagram showing the 800ms sun-and-moon theme transition, fixed-width navigation links, 8px scroll threshold, and first-visit page animations",
          caption:
            "Header & theme details · 800ms sun-and-moon transition, fixed-width nav links, and first-visit page animations.",
          width: 850,
          height: 650,
        },
      },
    ],
    detailSections: [
      {
        id: "home",
        title: "Home",
        body:
          "The home page introduces who I am in a single screen: a rotating role title, a portrait that follows your cursor, and a short intro where highlighted words (UX and HCI, design, frontend development, and interaction) respond when you hover, click, or drag them.",
        referenceLinks: [
          {
            label: "Rauno Freiberg’s 3D letter roll",
            url: "https://x.com/raunofreiberg/status/1826969932099104959",
          },
          {
            label: "Bendd’s interactive intro text",
            url: "https://www.bendd.me/",
          },
          {
            label: "James Chugh’s journey page",
            url: "https://www.jameschugh.com/journey",
          },
        ],
      },
      {
        id: "about-me",
        title: "About Me",
        body:
          "About Me traces my path from studying Computer Science and HCI at Yonsei University to building Matey in San Francisco, working at Sellpath, and focusing on design engineering today. As you read with Pause/Resume, 2×, and Skip controls, chapter photos rack-focus into view and mentioned skills drop into the stack below.",
        referenceLinks: [
          {
            label: "Motion’s word reveal",
            url: "https://motion.dev/examples/react-text-scroll-word-reveal",
          },
          {
            label: "Marc Brysbaert’s 2019 reading-speed study",
            url: "https://doi.org/10.1016/j.jml.2019.104047",
          },
        ],
      },
      {
        id: "projects-papers",
        title: "Projects",
        body:
          "Each project is presented on two translucent paper sheets lined up row by row: an overview with product visuals on the left, and the design decisions and diagrams behind it on the right. On desktop, a toggle in the bottom-right corner lets you spread the sheets side by side or stack them together.",
        referenceLinks: [
          {
            label: "MOSU Seoul’s paper menu",
            url: "https://mosuseoul.com/",
          },
          {
            label: "Emil Kowalski’s comparison wipe",
            url: "https://animations.dev/",
          },
          {
            label: "Apple’s dimensional drawings",
            url: "https://developer.apple.com/accessories/dimensional-drawings/",
          },
        ],
      },
      {
        id: "shell-and-theme",
        title: "Navigation & Theme",
        body:
          "Across every page, the header brings together a handwritten signature logo, fixed-width navigation links, an Apple-style curtain mobile menu with staggered links, and a sun-and-moon theme toggle. Switching between light and dark mode arcs the sun and moon across the viewport, and entrance animations play only on your first visit so moving between pages feels quick.",
        referenceLinks: [
          {
            label: "Rauno Freiberg’s Novelty",
            url: "https://rauno.me/craft/novelty",
          },
          {
            label: "Paco Coursey’s site",
            url: "https://paco.me/",
          },
          {
            label: "Linear’s mobile navigation",
            url: "https://linear.app/",
          },
        ],
      },
      {
        id: "project-meta",
        title: "Project facts",
        body:
          "Personal portfolio · Role: Design Engineer · Status: Live site. Stack: Next.js, TypeScript, React, Framer Motion, Web Animations API, View Transitions API, and CSS Subgrid.",
      },
    ],
    media: [
      {
        type: "image",
        src: "/images/projects/website_home.png",
        lightSrc: "/images/projects/website_home_light.png",
        alt: "Home page with rotating role title, interactive intro sentence, and cursor-tracking portrait",
        caption:
          "Home · rotating role title, interactive intro text, and cursor-tracking portrait.",
        width: 1440,
        height: 860,
      },
      {
        type: "image",
        src: "/images/projects/website_about.png",
        lightSrc: "/images/projects/website_about_light.png",
        alt: "About Me story showing collected skill tags and AI workflow tools",
        caption:
          "About Me · paced story that collects skills and AI tools as you read.",
        width: 1440,
        height: 860,
      },
      {
        type: "image",
        src: "/images/projects/website_projects.png",
        lightSrc: "/images/projects/website_projects_light.png",
        alt: "Projects page showing side-by-side overview and design-decision sheets",
        caption:
          "Projects · side-by-side overview and design-decision sheets with the stacking toggle.",
        width: 1440,
        height: 860,
      },
      {
        type: "image",
        src: "/images/projects/website_theme.png",
        lightSrc: "/images/projects/website_theme_light.png",
        alt: "Portfolio header with handwritten logo, navigation links, theme toggle, and footer",
        caption:
          "Header & theme · handwritten logo, navigation, theme toggle, and footer link.",
        width: 1440,
        height: 860,
      },
    ],
    role: "Design Engineer",
    description:
      "My personal portfolio, built around single-screen interactions, a paced About Me story, and layered project notes.",
    type: "side",
    url: "https://ymkim.vercel.app",
    stack: [
      { label: "Next.js", category: "frontend", proficiency: "strong" },
      { label: "TypeScript", category: "frontend", proficiency: "strong" },
      { label: "React", category: "frontend", proficiency: "strong" },
      { label: "Framer Motion", category: "design", proficiency: "strong" },
      { label: "CSS Modules", category: "design", proficiency: "soft" },
    ],
    details: {
      summary:
        "Designing a portfolio that feels interactive without relying on long scrolling. Outside the project case studies, every page fits on a single desktop screen—combining restrained inline interactions, a paced About Me story, and inspectable design notes.",
      whatThisProjectIs:
        "My personal portfolio website, structured around four distinct surfaces: a single-screen Home with inline word interactions and a cursor-tracking portrait, a reading-paced About Me story, two-sheet project pages pairing product visuals with design decisions, and a shared navigation shell with a sun-and-moon theme transition.",
      whatIFocusedOn:
        "I focused on keeping interactive details subtle until you engage with them, timing animations around natural reading speed, and making sure hover and layout changes never cause the page to jump.",
      implementation:
        "Built with Next.js, TypeScript, React, CSS Modules, CSS Subgrid, Framer Motion, the Web Animations API, and the View Transitions API.",
      meta: [
        "Context: Personal portfolio",
        "Role: Design Engineer",
        "Status: Live site",
        "Scope: Design, motion, and frontend implementation",
      ],
    },
  },
];
