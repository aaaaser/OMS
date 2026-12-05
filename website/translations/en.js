/**
 * English (en) — Official Website Dictionary for Oh My Stream (OMS)
 */
export const EN_TRANSLATIONS = {
  lang: "en",
  common: {
    brandName: "Oh My Stream",
    shortName: "OMS",
    tagline: "Your Stream, Your Style.",
    skipToContent: "Skip to main content",
    loading: "Loading content...",
    errorGeneric: "Unable to load this section right now.",
    copied: "Copied",
    copyCommand: "Copy Command",
    close: "Close",
    latestReleaseLabel: "Latest Release:",
    openMenuLabel: "Open navigation menu",
    closeMenuLabel: "Close navigation menu",
    primaryNavLabel: "Primary navigation",
    mobileNavLabel: "Mobile navigation",
    languageSwitcherLabel: "Select language",
    languageMenuLabel: "Available languages",
    activeLanguageBadge: "Active",
  },
  nav: {
    home: "Home",
    features: "Features",
    styles: "Styles",
    documentation: "Documentation",
    faq: "FAQ",
    changelog: "Changelog",
    about: "About",
    download: "Download",
  },
  footer: {
    description:
      "Your Stream, Your Style. Local streaming overlay and real-time alert studio for Windows creators.",
    productTitle: "Product",
    resourcesTitle: "Resources",
    communityTitle: "Community & Source",
    docsLink: "Documentation",
    tiktokGuideLink: "TikTok LIVE Studio Guide",
    obsGuideLink: "OBS Studio Guide",
    faqLink: "Frequently Asked Questions",
    aboutLink: "About OMS",
    githubRepo: "GitHub Repository",
    githubReleases: "GitHub Releases",
    issueSupport: "Issue Tracker & Support",
    discordCommunity: "Discord Community",
    copyrightNote: "Oh My Stream (OMS) · Official Product Website",
  },
  home: {
    meta: {
      title: "Oh My Stream (OMS) — Your Stream, Your Style.",
      description:
        "Oh My Stream (OMS) is a local Windows streaming overlay and real-time alert studio built for TikTok LIVE Studio and OBS Studio creators.",
      ogTitle: "Oh My Stream (OMS) — Your Stream, Your Style.",
      ogDescription:
        "Build real-time stream alerts, custom tickers, and portable .omsstyle themes locally on Windows for TikTok LIVE Studio and OBS.",
    },
    hero: {
      eyebrow: "Oh My Stream · Local Broadcast Studio",
      headline: "Your Stream, Your Style.",
      description:
        "Oh My Stream (OMS) runs directly on your Windows PC to power real-time TikTok LIVE alerts, custom overlays, running tickers, and isolated Browser Source URLs for TikTok LIVE Studio and OBS Studio.",
      primaryCta: "Download for Windows",
      secondaryCta: "Explore Features",
      metaPlatform: "Windows 10 & 11 x64",
      metaHostPrefix: "Runs on",
      simulatorAriaLabel: "Interactive Oh My Stream overlay preview",
      simulatorTitle: "OMS Live Overlay Simulator · Interactive Preview",
      simulatorControlsLabel: "Preview overlay event type",
      simulatorUrlLabel: "Browser Source URL:",
      tickerText1: "Welcome to the stream — drop a follow to join!",
      tickerText2: "Custom alerts synced in real time with OMS",
      events: {
        gift: {
          tabLabel: "Gift Alert",
          kicker: "Gift Event",
          title: "@aria_stream sent 5x Galaxy Rose!",
          body: "Celebration style · 500 coins · Audio chime enabled",
          url: "http://oms.local:3000/overlay/gift/gift-8f31a2",
          borderColor: "rgba(251, 191, 36, 0.65)",
          kickerColor: "#FBBF24",
        },
        follow: {
          tabLabel: "Follow Alert",
          kicker: "Follow Event",
          title: "Welcome @kai_plays!",
          body: "Neon Follow style · Slide Up entrance · 5s duration",
          url: "http://oms.local:3000/overlay/follow/follow-4c92e1",
          borderColor: "rgba(124, 92, 255, 0.7)",
          kickerColor: "#A78BFA",
        },
        comment: {
          tabLabel: "Comment Feed",
          kicker: "Comment Feed",
          title: "@mika_live: Audio levels sound super clean tonight!",
          body: "Chat Bubble · Keeps 5 or 10 latest comments visible · Optional timestamps",
          url: "http://oms.local:3000/overlay/comment/b45f874b",
          borderColor: "rgba(56, 189, 248, 0.7)",
          kickerColor: "#38BDF8",
        },
        subscribe: {
          tabLabel: "Subscribe Alert",
          kicker: "Subscribe Event",
          title: "@devon_studio subscribed to the live stream!",
          body: "Royal Crest style · Synced over ws://oms.local:3000/ws",
          url: "http://oms.local:3000/overlay/subscribe/sub-01",
          borderColor: "rgba(192, 132, 252, 0.7)",
          kickerColor: "#C084FC",
        },
      },
    },
    whatIs: {
      kicker: "What is Oh My Stream?",
      title: "A Local Web Studio Built for Live Creators.",
      description:
        "Oh My Stream is a standalone local web application for Windows. Instead of relying on remote cloud widgets or paid external signing APIs, you launch OMS from a single Start OMS.bat file and control everything right from your browser.",
      bullets: [
        "Connects directly to public TikTok LIVE broadcasts via creator username.",
        "Generates individual transparent Browser Source URLs per alert or ticker.",
        "Pushes font, color, animation, and text updates over local WebSockets immediately.",
        "Auto-saves all workspace edits externally outside your installation folder.",
      ],
      mediaAlt: "Dark creator streaming desk setup with studio microphone and ambient violet-blue lighting",
      mediaCaption: "Designed for TikTok LIVE Studio and OBS Studio workflows on Windows 10 and 11.",
    },
    whyChoose: {
      kicker: "Why Choose OMS?",
      title: "Creator Control Without Cloud Lock-In.",
      description:
        "Every part of your broadcast layout runs on your own machine—keeping overlay latency low and your customization files portable.",
      items: [
        {
          index: "01",
          title: "Runs Locally on Windows",
          description:
            "Double-click Start OMS.bat to start the local Node server, verify health checks, and open http://oms.local:3000/.",
        },
        {
          index: "02",
          title: "Realtime Config Sync",
          description:
            "Changes to typography, colors, text items, or entrance animations apply live inside OBS and TikTok LIVE Studio without manual reloads.",
        },
        {
          index: "03",
          title: "Zero Idle Dummy Noise",
          description:
            "Browser Sources initialize completely transparent and idle until a real viewer event or manual studio test arrives.",
        },
        {
          index: "04",
          title: "Persistent Auto-Save",
          description:
            "Workspaces save continuously outside the app folder with crash draft recovery, atomic backups, and JSON export.",
        },
      ],
    },
    featured: {
      kicker: "Core Capabilities",
      title: "Built Around Real Broadcast Modules.",
      description:
        "Every feature documented here corresponds directly to tools already running inside the Oh My Stream local application.",
      cta: "Read Full Feature Breakdown",
      cards: [
        {
          span2: true,
          title: "Individual Overlay URLs & Event Engine",
          description:
            "Manage dedicated alert channels for Follow, Comment (capped cleanly to 5 or 10 recent messages), Gift, Like, Share, and Subscribe—plus combined routes at /overlay, /overlay/alert, and /overlay/chat.",
          meta: "6 Event Types · Unified & Per-Instance URLs · OBS & TikTok LIVE Studio Ready",
        },
        {
          span2: false,
          title: "TikTok LIVE Connector",
          description:
            "Enter any public TikTok creator username to stream live gifts and viewer events via tiklive, plus trigger a built-in Test Gift without going live.",
        },
        {
          span2: false,
          title: "Running Text & Vertical Carousel",
          description:
            "Edit each ticker or 3D vertical carousel item independently with unique IDs, font styling, colors, opacity, and XY position offsets.",
        },
        {
          span2: false,
          title: "Portable .omsstyle Packages",
          description:
            "Save custom presets or import external .omsstyle files validated locally for safe JSON styling and media assets.",
        },
        {
          span2: false,
          title: "Live Preview & Customizer",
          description:
            "Test alerts, adjust entrance and exit transitions, configure sound chimes, and preview scene changes side by side.",
        },
      ],
    },
    stylesSpotlight: {
      kicker: "Custom Styles",
      title: "Shareable .omsstyle Themes.",
      description:
        "Oh My Stream includes built-in visual styles across Follow, Comment, Gift, Like, Share, and Subscribe alerts—and lets you export or import portable .omsstyle packages directly from the Styles page.",
      bullets: [
        "Built-in presets including Neon, Celebration, Chat Bubble, Gaming, and Minimal.",
        "Strict package validation blocks scripts and unsafe file types on import.",
        "Custom and imported styles persist outside the app directory across updates.",
      ],
      cta: "Explore Styles Gallery",
      mediaAlt: "Abstract dark glass layers and violet-blue light waves representing OMS overlay architecture",
      mediaCaption: "Layered transparent Browser Sources synchronized via WebSocket channels.",
    },
    workflow: {
      kicker: "How It Works",
      title: "From Download to Live Broadcast in Four Steps.",
      steps: [
        {
          index: "01. Launch",
          title: "Run Start OMS.bat",
          description:
            "Extract the Windows package and double-click Start OMS.bat to start the local server and open your dashboard.",
        },
        {
          index: "02. Connect",
          title: "Set Creator Username",
          description:
            "Connect to a live TikTok broadcast from the dashboard or test your setup immediately using Test Gift.",
        },
        {
          index: "03. Customize",
          title: "Style Every Overlay",
          description:
            "Tailor alert text, fonts, colors, positions, sounds, and ticker items—your work saves automatically as you edit.",
        },
        {
          index: "04. Broadcast",
          title: "Paste Into OBS / TikTok",
          description:
            "Copy any Individual Overlay URL on oms.local:3000 into a Browser Source in TikTok LIVE Studio or OBS.",
        },
      ],
    },
    ctaBand: {
      title: "Ready to Style Your Live Stream Locally?",
      description:
        "Download the latest Windows package from GitHub Releases or read the setup documentation for TikTok LIVE Studio and OBS Studio.",
      primaryCta: "Download for Windows",
      secondaryCta: "Read Documentation",
    },
  },
  features: {
    meta: {
      title: "Features — Oh My Stream (OMS)",
      description:
        "Explore Oh My Stream features: customizable stream alerts, individual Browser Source URLs, real-time WebSocket sync, .omsstyle packages, and local auto-save.",
      ogTitle: "Features — Oh My Stream (OMS)",
      ogDescription:
        "Real-time alerts, overlay management, structured text editing, .omsstyle theme packages, and local Windows architecture.",
    },
    hero: {
      kicker: "Implemented Capabilities",
      title: "Built Strictly for Real Live Broadcasts.",
      description:
        "Every module listed on this page reflects capabilities currently available inside Oh My Stream. Planned expansions are clearly marked Coming Soon.",
    },
    items: [
      {
        index: "01 · Alerts",
        title: "Customizable Stream Alerts",
        description:
          "Configure dedicated alerts for Follow, Comment, Gift, Like, Share, and Subscribe events with custom title templates, typography, colors, background opacity, entrance/exit animations, duration, and sound chimes.",
      },
      {
        index: "02 · Instances",
        title: "Overlay Management",
        description:
          "Create, duplicate, enable, disable, and manage multiple overlay instances with isolated URLs under /overlay/<type>/<id>, or combine feeds on /overlay, /overlay/alert, and /overlay/chat.",
      },
      {
        index: "03 · Events",
        title: "Real-time Event Display",
        description:
          "Connects publicly to TikTok LIVE rooms via creator username using tiklive, normalizes events into the OMS Event Bus, and routes them over WebSockets to active Browser Sources—with Comment overlays capped at 5 or 10 recent entries.",
      },
      {
        index: "04 · Text & Motion",
        title: "Custom Text & Visual Editing",
        description:
          "Includes dedicated editors for Running Text tickers and Vertical Text Carousel overlays, supporting per-item unique IDs, font sizes, colors, opacity, and XY position offsets.",
      },
      {
        index: "05 · Presets",
        title: "Style Management",
        description:
          "Browse built-in presets per event type inside the Overlay Library and switch styles in one click while keeping your alert text and timing intact.",
      },
      {
        index: "06 · Portability",
        title: "Import & Export .omsstyle",
        description:
          "Package overlay themes into self-contained omsstyle/1.0 JSON files with optional safe image/audio assets. Imported packages are validated locally and stored outside your install folder.",
      },
      {
        index: "07 · Verification",
        title: "Live Preview & Test Triggers",
        description:
          "Preview active scenes on /preview and trigger sample alerts or Test Gift events from the dashboard to verify timing, audio, and OBS positioning before going live.",
      },
      {
        index: "08 · Architecture",
        title: "Local Application & Auto-Save",
        description:
          "Runs locally on http://oms.local:3000/ via Start OMS.bat. All edits auto-save externally to %APPDATA%\\OhMyStream with crash draft recovery and JSON backups.",
      },
    ],
    roadmap: {
      kicker: "Roadmap",
      title: "Upcoming Additions (Coming Soon)",
      description:
        "Features below are planned for future updates and are not yet part of the current Windows release.",
      items: [
        {
          meta: "Coming Soon · Multi-Platform",
          title: "Additional Platform Connectors",
          description:
            "Direct event adapters for Twitch, YouTube Live, and Kick alongside the existing TikTok LIVE connector.",
        },
        {
          meta: "Coming Soon · Community",
          title: "Expanded Community .omsstyle Pack Library",
          description:
            "Curated downloadable .omsstyle packs contributed for ready-to-import overlay setups.",
        },
      ],
    },
  },
  styles: {
    meta: {
      title: "Styles Gallery — Oh My Stream (OMS)",
      description:
        "Browse Oh My Stream alert and overlay styles. Inspect demo style previews or download portable .omsstyle files ready for local import.",
      ogTitle: "Styles Gallery — Oh My Stream (OMS)",
      ogDescription:
        "Explore OMS overlay themes across Follow, Comment, Gift, Like, Share, and Subscribe events.",
    },
    hero: {
      kicker: ".omsstyle Gallery",
      title: "Overlay Styles Built for Dark Broadcasts.",
      description:
        "Filter style previews across OMS alert categories. Cards marked Demo Preview demonstrate presets available inside the OMS desktop app; downloadable .omsstyle files can be imported directly on your local Styles page.",
    },
    filters: {
      groupLabel: "Filter styles by event category",
      all: "All Styles",
      gift: "Gift",
      follow: "Follow",
      comment: "Comment",
      like: "Like",
      share: "Share",
      subscribe: "Subscribe",
    },
    labels: {
      demoBadge: "Demo Preview",
      includedBadge: "Included .omsstyle",
      inspectBtn: "Inspect Details",
      downloadBtn: "Download .omsstyle",
      modalDownloadBtn: "Download .omsstyle File",
      modalDemoNote:
        "Available as an interactive preset inside the local OMS Overlay Library and exportable to .omsstyle from your studio.",
      emptyState: "No styles matched this category.",
    },
    items: [
      {
        id: "gift-celebration",
        name: "Celebration",
        category: "gift",
        categoryLabel: "Gift Alert",
        description:
          "Festive gold-and-amber spotlight card tailored for live creator gift drops.",
        accentColor: "#FBBF24",
        bgColor: "#1A140B",
        textColor: "#FEF3C7",
        sampleUser: "@aria_stream",
        sampleMessage: "Sent 5x Galaxy Rose!",
        animationLabel: "Pop in · Zoom out · 6s",
        isDemo: false,
        downloadUrl: "/downloads/gift-celebration.omsstyle",
        downloadFilename: "gift-celebration.omsstyle",
      },
      {
        id: "follow-neon",
        name: "Neon Follow",
        category: "follow",
        categoryLabel: "Follow Alert",
        description:
          "Electric violet rim frame calibrated for dark broadcast overlays and crisp typography.",
        accentColor: "#7C5CFF",
        bgColor: "#101223",
        textColor: "#F3F4F6",
        sampleUser: "@kai_plays",
        sampleMessage: "Just followed the channel",
        animationLabel: "Slide Up · Fade · 5s",
        isDemo: true,
      },
      {
        id: "comment-chat-bubble",
        name: "Chat Bubble",
        category: "comment",
        categoryLabel: "Comment Overlay",
        description:
          "Readable chat card displaying the 5 or 10 most recent live viewer comments with optional timestamps.",
        accentColor: "#38BDF8",
        bgColor: "#0F172A",
        textColor: "#E0F2FE",
        sampleUser: "@mika_live",
        sampleMessage: "Audio levels sound super clean tonight!",
        animationLabel: "Rolling Feed · 5–10 items",
        isDemo: true,
      },
      {
        id: "like-pulse",
        name: "Heart Burst",
        category: "like",
        categoryLabel: "Like Alert",
        description:
          "Compact milestone card highlighting viewer tap streaks and heart bursts.",
        accentColor: "#FB7185",
        bgColor: "#1F1118",
        textColor: "#FFE4E6",
        sampleUser: "@nina_irl",
        sampleMessage: "Sent 250 likes",
        animationLabel: "Bounce · Fade · 4s",
        isDemo: true,
      },
      {
        id: "share-social",
        name: "Social Signal",
        category: "share",
        categoryLabel: "Share Alert",
        description:
          "Crisp indigo highlight banner that spotlights viewers sharing the live stream.",
        accentColor: "#818CF8",
        bgColor: "#131524",
        textColor: "#E0E7FF",
        sampleUser: "@rafi_host",
        sampleMessage: "Shared the broadcast",
        animationLabel: "Slide Right · Fade · 4s",
        isDemo: true,
      },
      {
        id: "subscribe-royal",
        name: "Royal Crest",
        category: "subscribe",
        categoryLabel: "Subscribe Alert",
        description:
          "High-contrast violet and gold membership alert for channel subscribers.",
        accentColor: "#C084FC",
        bgColor: "#161024",
        textColor: "#F5F3FF",
        sampleUser: "@devon_studio",
        sampleMessage: "Subscribed to the channel",
        animationLabel: "Zoom · Fade · 6s",
        isDemo: true,
      },
      {
        id: "follow-gaming",
        name: "Esports HUD",
        category: "follow",
        categoryLabel: "Follow Alert",
        description:
          "Sharp angled electric-blue frame built for competitive gaming layouts.",
        accentColor: "#38BDF8",
        bgColor: "#0B1320",
        textColor: "#F0F9FF",
        sampleUser: "@zenith_gg",
        sampleMessage: "Joined the squad",
        animationLabel: "Slide Left · Slide Right · 5s",
        isDemo: true,
      },
      {
        id: "gift-neon",
        name: "Neon Spotlight",
        category: "gift",
        categoryLabel: "Gift Alert",
        description:
          "Vibrant indigo and violet gift highlight designed for evening creator streams.",
        accentColor: "#A855F7",
        bgColor: "#140F24",
        textColor: "#FAF5FF",
        sampleUser: "@sora_creator",
        sampleMessage: "Sent 1x Neon Crown",
        animationLabel: "Pop · Fade · 5s",
        isDemo: true,
      },
    ],
  },
  download: {
    meta: {
      title: "Download — Oh My Stream (OMS)",
      description:
        "Download Oh My Stream for Windows 10 and 11 (x64) from GitHub Releases. View system requirements, release highlights, and quick installation steps.",
      ogTitle: "Download — Oh My Stream (OMS)",
      ogDescription:
        "Get the latest Windows 10/11 x64 release of Oh My Stream via GitHub Releases.",
    },
    hero: {
      kicker: "Windows Release",
      title: "Download Oh My Stream for Windows.",
      description:
        "Official Windows packages are distributed via GitHub Releases. Run OMS as a self-contained local web app directly from your computer.",
      primaryBtnPrefix: "Download Latest Release",
      secondaryBtn: "All GitHub Releases",
      sizeNote: "See latest GitHub Release asset size",
    },
    specs: {
      title: "System Requirements",
      description:
        "Minimum environment needed to run the OMS local studio and transparent Browser Sources smoothly.",
      rows: [
        { label: "Operating System", value: "Windows 10 / Windows 11 (64-bit)" },
        {
          label: "Runtime",
          value: "Node.js LTS (>= 20) or bundled runtime\\node.exe when included",
        },
        { label: "Package Format", value: "Windows Portable ZIP (OMS-win64)" },
        { label: "Default Port & Host", value: "http://oms.local:3000/ (127.0.0.1:3000)" },
        { label: "Broadcast Software", value: "TikTok LIVE Studio or OBS Studio (Browser Source)" },
        {
          label: "User Data Storage",
          value: "%APPDATA%\\OhMyStream (persists outside app folder)",
        },
      ],
    },
    install: {
      index: "Quick Setup",
      title: "Short Installation Guide",
      steps: [
        "Download the latest OMS-win64 release archive from GitHub Releases and extract it to a writable folder (e.g. D:\\Apps\\OhMyStream).",
        "If node_modules is not bundled in the release archive and you are building from source, run npm install --omit=dev once.",
        "To enable http://oms.local:3000/ in TikTok LIVE Studio, open an Administrator terminal in the OMS folder and run npm run setup:host once.",
        "Double-click Start OMS.bat. The dashboard opens in your default browser automatically once local health passes.",
      ],
      releaseNotePrefix: "Release Notes:",
      releaseNoteBodyBefore: "Read the complete list of additions and fixes for",
      releaseNoteLinkText: "Changelog",
      releaseNoteBodyAfter: "page.",
    },
  },
  docs: {
    meta: {
      title: "Documentation — Oh My Stream (OMS)",
      description:
        "Official documentation for Oh My Stream (OMS): installation, oms.local setup, editing alerts, managing .omsstyle themes, OBS Studio, and TikTok LIVE Studio setup.",
      ogTitle: "Documentation — Oh My Stream (OMS)",
      ogDescription:
        "Step-by-step setup guides for Oh My Stream, TikTok LIVE Studio, OBS Browser Sources, and .omsstyle themes.",
    },
    hero: {
      kicker: "Documentation",
      title: "Oh My Stream User Guide.",
      description:
        "Practical setup instructions based directly on the current OMS local web app architecture. Sections awaiting visual walkthroughs or expanded edge-case notes are marked clearly.",
    },
    sidebarTitle: "Contents",
    sections: [
      {
        id: "getting-started",
        navTitle: "1. Getting Started",
        heading: "1. Getting Started",
        paragraphs: [
          "Oh My Stream runs a local Express + WebSocket + Vite/React server on your Windows PC and exposes both a studio dashboard and transparent Browser Source endpoints. Because everything runs locally, overlay edits sync over ws://oms.local:3000/ws with minimal delay.",
        ],
        note: "Documentation covers implemented features up to the latest release. Illustrated step-by-step screenshots will be added in an upcoming docs pass.",
      },
      {
        id: "installation",
        navTitle: "2. Installation",
        heading: "2. Installation",
        orderedList: [
          "Download the latest Windows package from the Download page.",
          "Extract the folder anywhere you have write permissions (for example C:\\Tools\\OhMyStream).",
          "Confirm Node.js LTS (>= 20) is installed, or verify that runtime\\node.exe is present if using a self-contained bundle.",
          "If installing dependencies from source, run npm install once before launching.",
        ],
      },
      {
        id: "first-setup",
        navTitle: "3. First Setup",
        heading: "3. First Setup",
        paragraphs: [
          "TikTok LIVE Studio validates Browser Source URLs strictly and requires a mapped hostname with explicit port 3000 (http://oms.local:3000/). Run the local hostname helper once as Administrator to map 127.0.0.1 oms.local in your Windows hosts file:",
        ],
        commandId: "cmd-setup-host",
        command: "npm run setup:host",
        afterParagraph:
          "After mapping oms.local, double-click Start OMS.bat. Your browser will open http://oms.local:3000/ once the health check responds.",
      },
      {
        id: "dashboard-overview",
        navTitle: "4. Dashboard Overview",
        heading: "4. Dashboard Overview",
        paragraphs: [
          "The dashboard gives you one place to connect to your live TikTok creator username, send a manual Test Gift, inspect incoming live gift logs, monitor WebSocket realtime sync status, and see live auto-save confirmation in the top bar.",
        ],
        bullets: [
          "Dashboard: Creator connection status, live event log, and scene status.",
          "Overlay Library & Instances: Manage individual alert, ticker, and carousel overlays.",
          "Styles: Browse, save, import, and export .omsstyle files.",
          "Events & Preview: Inspect stream interactions and test alert playback.",
          "Settings: Configure port, auto-open browser, local host checks, and external workspace backups.",
        ],
      },
      {
        id: "creating-an-overlay",
        navTitle: "5. Creating an Overlay",
        heading: "5. Creating an Overlay",
        paragraphs: [
          "Open Overlay Instances (/overlays/instances) or any event editor page to create a new overlay instance. Each instance receives a unique ID such as gift-8f31a2 and an isolated URL for your streaming software.",
          "Available overlay types include Follow, Comment, Gift, Like, Share, Subscribe, Running Text, and Vertical Text Carousel.",
        ],
      },
      {
        id: "editing-alerts",
        navTitle: "6. Editing Alerts",
        heading: "6. Editing Alerts",
        paragraphs: [
          "On any alert editor page, open the customizer panel to modify title text, font family, size, weight, color, background opacity, position, entrance/exit animation, duration, and audio chime.",
        ],
        bullets: [
          "Changes are sent in real time over WebSocket to any open Browser Source using that instance URL.",
          "For Comment overlays, choose between displaying the 5 or 10 most recent comments and toggling timestamps.",
          "In Running Text and Vertical Text Carousel, each text item keeps its own ID and individual typography/offset controls.",
          "Every edit auto-saves automatically to your external workspace directory.",
        ],
      },
      {
        id: "managing-styles",
        navTitle: "7. Managing Styles",
        heading: "7. Managing Styles",
        paragraphs: [
          "Visit the Styles page inside OMS to browse built-in presets, save your current alert setup as a custom .omsstyle file, import files shared by others, or export themes to disk.",
          "OMS validates imported .omsstyle packages strictly—scripts and unsafe payloads are rejected automatically while verified custom and imported styles are preserved in %APPDATA%\\OhMyStream\\styles\\.",
        ],
      },
      {
        id: "browser-source-setup",
        navTitle: "8. Browser Source Setup",
        heading: "8. Browser Source Setup",
        paragraphs: [
          "Browser Source overlays are completely transparent by default and stay idle until a real TikTok LIVE event or dashboard test trigger arrives. Copy either:",
        ],
        bullets: [
          "An individual instance URL: http://oms.local:3000/overlay/gift/<id>",
          "Unified all-in-one route: http://oms.local:3000/overlay",
          "Alerts-only or chat-only routes: http://oms.local:3000/overlay/alert and http://oms.local:3000/overlay/chat",
        ],
      },
      {
        id: "tiktok-live-studio",
        navTitle: "9. TikTok LIVE Studio Setup",
        heading: "9. TikTok LIVE Studio Setup",
        orderedList: [
          "Ensure npm run setup:host was executed once as Administrator so oms.local resolves to 127.0.0.1.",
          "Start OMS via Start OMS.bat.",
          "In TikTok LIVE Studio, click Add Source → Link / Browser Source.",
          "Paste the exact URL with explicit port 3000, e.g. http://oms.local:3000/overlay/comment/b45f874b.",
          "Set your desired width and height (for example 1920 × 1080 for full canvas or custom dimensions).",
        ],
      },
      {
        id: "obs-setup",
        navTitle: "10. OBS Setup",
        heading: "10. OBS Studio Setup",
        orderedList: [
          "Start OMS via Start OMS.bat.",
          "In OBS Studio, click + → Browser in your Sources dock.",
          "Paste an individual OMS overlay URL such as http://oms.local:3000/overlay/gift/gift-8f31a2.",
          "Leave Custom CSS empty unless applying extra scene overrides; OMS already renders a transparent background.",
          "Test playback from the OMS Dashboard using Test Gift or the Preview page.",
        ],
      },
      {
        id: "troubleshooting",
        navTitle: "11. Troubleshooting",
        heading: "11. Troubleshooting",
        bullets: [
          "TikTok LIVE Studio displays 'Enter correct URL': Make sure the URL includes explicit port :3000 (for example http://oms.local:3000/overlay/...) and verify npm run setup:host mapped oms.local.",
          "OMS fails to start or port 3000 is busy: Check logs\\oms.log in your OMS folder or adjust the server port in Settings.",
          "TikTok LIVE connection fails: Confirm the creator account is currently live publicly and check your network connection. OMS uses an anonymous public connector without requiring TikTok password or cookies.",
          "Unsaved changes after unexpected close: Check the Draft Recovery banner at the top of the dashboard or restore a snapshot from Settings → Workspace Storage & Backups.",
        ],
        note: "Need deeper troubleshooting? Advanced firewall and multi-monitor DPI notes are still being expanded—open an issue on GitHub if you hit an edge case.",
      },
      {
        id: "faq",
        navTitle: "12. Quick FAQ",
        heading: "12. Frequently Asked Questions",
        paragraphs: [
          "Visit the dedicated FAQ page for complete answers regarding accounts, external persistence, and transparent Browser Source behavior.",
        ],
        faqLinkText: "Open Full FAQ Page",
      },
    ],
  },
  faq: {
    meta: {
      title: "FAQ — Oh My Stream (OMS)",
      description:
        "Frequently asked questions about Oh My Stream (OMS): Windows installation, oms.local, TikTok LIVE Studio, OBS Studio, .omsstyle themes, and local auto-save.",
      ogTitle: "FAQ — Oh My Stream (OMS)",
      ogDescription:
        "Answers to common setup and workflow questions for Oh My Stream creators.",
    },
    hero: {
      kicker: "Frequently Asked Questions",
      title: "Answers for Live Creators.",
      description:
        "Clear, straightforward answers covering installation, Browser Sources, and local workspace persistence.",
    },
    items: [
      {
        question: "Does Oh My Stream require an account or paid API plan?",
        answer:
          "No. OMS runs locally on your Windows PC and uses an anonymous public TikTok LIVE connector without requiring TikTok passwords, session cookies, or paid signing endpoints.",
      },
      {
        question: "Why does my Browser Source look empty when I first add it?",
        answer:
          "By design, overlays stay completely transparent and quiet while idle so dummy text never leaks onto your live broadcast. Send a Test Gift from the dashboard or connect to a live stream to see alerts play.",
      },
      {
        question: "Why must the overlay URL include :3000 (http://oms.local:3000/...)?",
        answer:
          "TikTok LIVE Studio strictly validates local URLs and rejects hostnames without an explicit port. Port 3000 has been verified to work seamlessly inside both TikTok LIVE Studio and OBS Studio.",
      },
      {
        question: "Where are my edited alerts, text items, and custom styles stored?",
        answer:
          "On Windows, workspace JSON files and custom or imported .omsstyle packages are stored in %APPDATA%\\OhMyStream—outside the OMS install directory—so updating the app folder never erases your work.",
      },
      {
        question: "Do dashboard edits update OBS or TikTok LIVE Studio immediately?",
        answer:
          "Yes. OMS pushes typography, color, text, animation, position, and background opacity updates over local WebSockets at ws://oms.local:3000/ws.",
      },
      {
        question: "Are macOS or Linux end-user packages available?",
        answer:
          "Official packaged releases currently target Windows 10 and Windows 11 (x64) with the Start OMS.bat launcher. Additional desktop OS packages are not yet released.",
      },
    ],
    ctaDocs: "Read Full Documentation",
  },
  changelog: {
    meta: {
      title: "Changelog — Oh My Stream (OMS)",
      description:
        "Version history and release notes for Oh My Stream (OMS), tracking new features, improvements, and fixes across Windows releases.",
      ogTitle: "Changelog — Oh My Stream (OMS)",
      ogDescription:
        "Release history, new capabilities, and bug fixes for Oh My Stream.",
    },
    hero: {
      kicker: "Release History",
      title: "Oh My Stream Changelog.",
      description:
        "Structured version log covering new features, stability improvements, and bug fixes across OMS releases.",
    },
    labels: {
      features: "New Features",
      improvements: "Improvements",
      fixes: "Bug Fixes",
    },
    entries: [
      {
        version: "v0.2.0",
        date: "2026-12-04",
        title: "Persistent Workspace, Auto-Save & Browser Source Hydration",
        summary:
          "Introduces automatic external disk persistence, crash draft recovery, rotating workspace backups, and per-item structured text editing.",
        features: [
          "External JSON workspace storage stored outside the app folder (%APPDATA%\\OhMyStream on Windows) across separated domain files.",
          "Debounced auto-save across alert editors, overlay instances, style selections, text items, and dashboard settings with live Topbar save status.",
          "Crash draft recovery banner and rotating automatic/manual backups with JSON export and restore in Settings.",
          "Structured ID-based text elements for Running Text and Vertical Text Carousel with per-item typography, color, opacity, and offset controls.",
          "Direct HTTP + WebSocket configuration hydration for standalone OBS and TikTok LIVE Studio Browser Sources after restarts.",
        ],
        improvements: [
          "Restores active overlay instance, open editor tabs, customizer state, play/pause state, and last entered TikTok creator username across sessions.",
          "Migrates custom and imported .omsstyle packages safely to the external user data directory.",
        ],
        fixes: [
          "Prevented editing or adding one ticker/carousel text item from altering sibling items.",
          "Added atomic writes with .bak fallback recovery to protect saved overlay files from incomplete writes.",
        ],
      },
      {
        version: "v0.1.0",
        date: "2026-11-18",
        title: "Local Web App Architecture, TikTok LIVE Engine & .omsstyle Studio",
        summary:
          "Initial Windows local web app release designed for TikTok LIVE Studio and OBS Studio Browser Sources.",
        features: [
          "Single-click Windows launcher (Start OMS.bat) with automatic health checks, port fallback, and default browser opening to http://oms.local:3000/.",
          "Live TikTok creator connection using anonymous public connection (tiklive), real-time event normalizer, and Test Gift simulator.",
          "Individual transparent Browser Source URLs for Follow, Comment (5–10 recent rolling feed), Gift, Like, Share, Subscribe, Running Text, and Vertical Text Carousel.",
          "Instant WebSocket configuration sync (/ws) pushing font, color, position, background, and animation changes directly to active overlays.",
          "Local .omsstyle package manager with schema validation, media asset limits, import, custom save, and export.",
        ],
        improvements: [
          "Event-driven transparent initial overlay state without automatic dummy alerts on Browser Source startup.",
          "Local hostname setup utility (npm run setup:host) mapping oms.local to 127.0.0.1 for TikTok LIVE Studio compatibility.",
        ],
        fixes: [
          "Handled ttwid bootstrap and reconnect stabilization for public TikTok LIVE rooms.",
        ],
      },
    ],
  },
  about: {
    meta: {
      title: "About — Oh My Stream (OMS)",
      description:
        "Learn the vision behind Oh My Stream (OMS): giving live streamers complete local control over alerts, overlays, and custom styles without cloud lock-in.",
      ogTitle: "About — Oh My Stream (OMS)",
      ogDescription:
        "Built around one idea: your broadcast overlays belong on your machine under your control.",
    },
    hero: {
      kicker: "Project Vision",
      title: "Your Stream, Your Style.",
      description:
        "Oh My Stream was created to give live streamers, hosts, and content creators a responsive local overlay studio without mandatory subscriptions or remote cloud dependencies.",
    },
    vision: {
      title: "Why Local-First Matters for Live Broadcasts",
      lead:
        "Most alert tools keep your layouts, alert triggers, and theme files behind remote web dashboards. When an external service stalls or changes pricing, your stream aesthetic suffers.",
      body:
        "OMS runs directly on your Windows computer as a lightweight local web server. You edit alerts in your browser, watch Browser Sources inside OBS Studio or TikTok LIVE Studio react over local WebSockets, and keep every style and backup JSON file in your own user directory.",
    },
    principles: {
      title: "Design Principles",
      items: [
        {
          label: "Creator Ownership:",
          text: "Configuration files, backups, and custom .omsstyle themes remain readable JSON on your PC.",
        },
        {
          label: "Clean Stage Output:",
          text: "Overlays start transparent and quiet until real viewer activity occurs.",
        },
        {
          label: "Compatible Workflows:",
          text: "Built specifically around standard Browser Source URLs on oms.local:3000.",
        },
        {
          label: "Open Development:",
          text: "Releases, documentation, and issue reporting live transparently on GitHub.",
        },
      ],
      githubBtn: "View GitHub Project",
      supportBtn: "Support & Issues",
    },
  },
  notFound: {
    meta: {
      title: "Page Not Found — Oh My Stream (OMS)",
      description:
        "The requested Oh My Stream page could not be found. Return to the homepage, download OMS for Windows, or browse the documentation.",
    },
    kicker: "Error 404",
    title: "This Broadcast Route Is Offline.",
    description:
      "The page you requested does not exist on the Oh My Stream website or may have moved. Use the links below to jump back in.",
    homeBtn: "Back to Home",
    downloadBtn: "Download OMS",
    docsBtn: "Browse Documentation",
  },
};
