import { AboutCardType, experienceType, OfferCardType } from "@/types";
import { FaCode, FaUserGraduate } from "react-icons/fa6";
import { HeroType } from "@/types";
import {
  SiReact, SiNextdotjs, SiTypescript, SiTailwindcss, SiHtml5, SiCss,
  SiC, SiGnubash, SiPython, SiGit, SiGithub, SiLatex, SiTypst,
  SiLinux, SiNpm, SiMarkdown,
  SiVite,
  SiNetlify,
  SiShadcnui,
  SiFirebase,
  SiStripe,
  SiExpo,
  SiSupabase,
  SiSwift
} from "react-icons/si";
import { VscVscodeInsiders } from "react-icons/vsc";
import { ProjectCardType, ProjectGroup } from "@/types";
import { JSX } from "react";
import { TbBrandReactNative, TbScubaDiving } from "react-icons/tb";



export const cards: AboutCardType[] = [
  {
    icon: <FaCode className='h-8 w-8' />,
    title: "Languages and Frameworks",
    description: "Experience with HTML, CSS, Javascript, Typescript, TailwindCSS, React, Next.js",
    tags: ["HTML", "CSS", "Typescript", "TailwindCSS", "React", "NextJS", "ReactNative"]
  },
  {
    icon: <FaUserGraduate className='h-8 w-8' />,
    title: "Education and Experience",
    description: "BSc in Computer Science from University of Padua, ~2 years of experience as a self-taught developer",
    tags: ["BSc", "Computer Science", "Web Development"]
  }, {

    icon: <TbScubaDiving className='h-8 w-8' />,
    title: "Hobbies",
    description: "Scuba diving, hiking and gaming are what keeps me going in my free time, and coffee, lots of coffee.",
    tags: ["Divemaster", "Deep Guide", "Mountain", "Sport", "Coffee"]
  }
]


export const obj: HeroType = {
  title: "Orlando V. M. Ferazzani",
  subtitle: "Fullstack Developer based in Padua. I have a BSc in Computer Science, with a couple of years of self-taught experience in web development.",
  src: "/uw.webp",
  alt: "Profile Image",
  button1: {
    text: "See My Work",
    link: "#projects"
  },
  button2: {
    text: "My CV",
    link: "/CV_Eng.pdf"
  },
  icon: { key: true, link: "#projects" },
  socials: true
}



export const techLogos = [
  {
    node: <SiReact />, title: "React", href: "https://react.dev"
  },
  {
    node: <SiExpo />, title: "Expo", href: "https://expo.dev"
  },
  {
    node: <TbBrandReactNative />, title: "React Native", href: "https://reactnative.dev"
  },
  {
    node: <SiSupabase />, title: "Supabase", href: "https://supabase.com"
  },
  {
    node: <SiNextdotjs />, title: "Next.js", href: "https://nextjs.org"
  },
  {
    node: <SiTypescript />, title: "TypeScript", href: "https://www.typescriptlang.org"
  },
  {
    node: <SiSwift />, title: "Swift", href: "https://www.swift.org"
  },
  {
    node: <SiTailwindcss />, title: "Tailwind CSS", href: "https://tailwindcss.com"
  },
  { node: <SiHtml5 />, title: "HTML", href: "" },
  {
    node: <SiCss />, title: "CSS", href: "https://developer.mozilla.org/en-US/docs/Web/CSS"
  },
  {
    node: <SiC />, title: "C", href: "https://en.wikipedia.org/wiki/C_(programming_language)"
  },
  { node: <SiGnubash />, title: "Bash", href: "" },
  {
    node: <SiPython />, title: "Python", href: "https://www.python.org"
  },
  {
    node: <SiGit />, title: "Git", href: "https://git-scm.com"
  },
  {
    node: <SiGithub />, title: "GitHub", href: "https://github.com"
  },
  {
    node: <SiLatex />, title: "LaTeX", href: "https://latex.org"
  },
  {
    node: <SiTypst />, title: "Typst", href: "https://typst.app"
  },
  {
    node: <SiLinux />, title: "Linux", href: "https://linux.org"
  },
  {
    node: <SiNpm />, title: "NPM", href: "https://www.npmjs.com"
  },
  {
    node: <SiMarkdown />, title: "Markdown", href: "https://www.markdownguide.org"
  },
  { node: <VscVscodeInsiders />, title: "VSCode", href: "https://code.visualstudio.com" },

]


// Shown in this order, three to a row on a wide screen.
export const projects: ProjectCardType[] = [
  {
    title: "Cornice",
    group: "mac",
    description: "A menu bar replacement for my Mac, made of Liquid Glass pills: Spaces, weather, open pull requests, system stats and quick controls. It takes its colours from the wallpaper and passes them on to my terminal too.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/cornice-wave.webp", "/cornice-fuji.webp", "/cornice-horatii.webp"],
    githubLink: "https://github.com/orlifera/cornice",
    demoLink: "https://cornice-app.netlify.app",
    wip: false,
  },
  {
    title: "Vinyl",
    group: "mac",
    description: "A turntable that lives on your desktop and plays along with Spotify or Apple Music. The album you're listening to shows up on the sleeve, and the record spins until you hit pause. I built it for the Mac, then for Windows and Fire TV.",
    tags: ["Swift", "AppKit", "macOS", "C#", "Windows (beta)", "Java"],
    image: ["/vinyl-after-hours.webp", "/vinyl2.webp", "/vinyl3.webp"],
    githubLink: "https://github.com/orlifera/vinyl",
    demoLink: "https://vinyl-desktop.netlify.app",
    wip: false,
  },
  {
    title: "Mensola",
    group: "mac",
    description: "Italian for shelf. A second dock for the Mac, made of small live widgets: weather, to-dos, a focus timer, my GitHub reviews and more. Click a tile and it opens into a card.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)", "Supabase"],
    image: ["/mensola-morning.webp", "/mensola-focus.webp", "/mensola-evening.webp"],
    githubLink: "https://github.com/orlifera/mensola",
    demoLink: "https://mensola.netlify.app",
    wip: false,
  },
  {
    title: "Parkito Website",
    group: "parkito",
    description: "Main website for the startup I'm currently working at. Parkito is a rising reality in the short-term rental industry. We are like AirBnB but for private parkings.",
    tags: ["NextJS", "Typescript", "TailwindCSS", "Netlify", "ShadcnUI"],
    image: ["/parkito-web.webp", "/parkito-web2.webp"],
    githubLink: "/no",
    demoLink: "https://parkito.app/",
    wip: false,
  },
  {
    title: "Parkito Host Dashboard",
    group: "parkito",
    description: "Host Dashboard for the startup I'm currently working at. This CRUD web application is only accessible for Hosts, users who rent their parking through our platform.",
    tags: ["NextJS", "Typescript", "TailwindCSS", "Netlify", "ShadcnUI", "Supabase", "Auth", "CRUD"],
    image: ["/parkito-dashboard.webp", "/parkito-dashboard2.webp"],
    githubLink: "/no",
    demoLink: "/no",
    wip: false,
  },
  {
    title: "Parkito App",
    group: "parkito",
    description: "Parkito's mobile app. This is the core of the Startup, the main product and where the magic happens.",
    tags: ["React Native", "Uniwind", "Typescript", "TailwindCss", "Expo", "Supabase", "CRUD"],
    image: ["/parkito-app.webp", "/parkito-app2.webp"],
    githubLink: "/no",
    demoLink: "https://parkito.onelink.me/86z0/bjekqlbd",
    phones: true,
    wip: false,
  },
  {
    title: "Tavolozza",
    group: "mac",
    description: "Italian for palette. Pick a wallpaper or a plain colour, and it makes a matching theme for my terminal and its tools. Text always keeps enough contrast to read, whatever the picture.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/tavolozza-wave.webp", "/tavolozza-plain.webp", "/tavolozza-fuji.webp"],
    githubLink: "https://github.com/orlifera/tavolozza",
    demoLink: "https://tavolozza-app.netlify.app",
    wip: false,
  },
  {
    title: "Timbro",
    group: "mac",
    description: "Italian for stamp. It redraws folder and app icons in the colours of the wallpaper, and puts the old ones back whenever you like.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/timbro-wave.webp", "/timbro-fuji.webp", "/timbro-horatii.webp"],
    githubLink: "https://github.com/orlifera/timbro",
    demoLink: "https://timbro-app.netlify.app",
    wip: false,
  },
  {
    title: "Oblò",
    group: "mac",
    description: "Italian for porthole. A live wallpaper that goes for a dive: just under the surface in the morning, 44 metres down at night. I can't be underwater all day, so my desktop is.",
    tags: ["Swift", "Metal", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/oblo-9.webp", "/oblo-14.webp", "/oblo-23.webp"],
    githubLink: "https://github.com/orlifera/oblo",
    demoLink: "https://oblo-app.netlify.app",
    wip: false,
  },
  {
    title: "Persiana",
    group: "mac",
    description: "Italian for shutter. It lays the light of a window across your wallpaper, and that light follows the real sun and the clouds outside.",
    tags: ["Swift", "Metal", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/persiana-morning.webp", "/persiana-evening.webp", "/persiana-moon.webp"],
    githubLink: "https://github.com/orlifera/persiana",
    demoLink: "https://persiana-app.netlify.app",
    wip: false,
  },
  {
    title: "Lanterna",
    group: "mac",
    description: "It softly dims everything on the Mac except the window you're using. Switch windows and the light moves along.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/lanterna-1.webp", "/lanterna-2.webp"],
    githubLink: "https://github.com/orlifera/lanterna",
    demoLink: "https://lanterna-app.netlify.app",
    wip: false,
  },
  {
    title: "Vetrata",
    group: "mac",
    description: "Italian for stained-glass window. It replaces Command-Tab with large live previews, and keeps the windows of the same project together.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/vetrata-board.webp"],
    githubLink: "https://github.com/orlifera/vetrata",
    demoLink: "https://vetrata-app.netlify.app",
    wip: false,
  },
  {
    title: "Portineria",
    group: "mac",
    description: "Italian for the doorman's desk. It shows every dev server running on the Mac, with its project and port, and opens or stops it in one click.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/portineria-panel.webp"],
    githubLink: "https://github.com/orlifera/portineria",
    demoLink: "https://portineria-app.netlify.app",
    wip: false,
  },
  {
    title: "Valigia",
    group: "mac",
    description: "Italian for suitcase. It packs a Mac's apps, settings and themes into one folder and unpacks them on the next Mac. Keys and logins stay home.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS", "C#", "Windows (beta)"],
    image: ["/valigia-pack.webp", "/valigia-unpack.webp"],
    githubLink: "https://github.com/orlifera/valigia",
    demoLink: "https://valigia-app.netlify.app",
    wip: false,
  },
  {
    title: "Citofono",
    group: "mac",
    description: "Italian for intercom. A notch on the side of the Mac's screen for Claude Code: a ring that fills with the week's usage, and a mark when a session asks me something. Under the pointer it opens into the list of sessions.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS"],
    image: ["/citofono-open.webp", "/citofono-closed.webp", "/citofono-quiet.webp"],
    githubLink: "https://github.com/orlifera/citofono",
    demoLink: "https://citofono-app.netlify.app",
    wip: false,
  },
  {
    title: "Cantina",
    group: "mac",
    description: "Italian for the cellar. It lists the build leftovers of old projects, like node_modules and Xcode build folders, under the folders I add, and moves the ones I tick to the Trash.",
    tags: ["Swift", "SwiftUI", "AppKit", "macOS"],
    image: ["/cantina-panel.webp"],
    githubLink: "https://github.com/orlifera/cantina",
    demoLink: "https://cantina-mac.netlify.app",
    wip: false,
  },
  {
    title: "Thinky",
    group: "other",
    description: "My BSc thesis project. An interactive WebApp made for UniPD's OpenDay activities. It's built to be used strictly under guidance of a professor, and its purpose is to show students that computer science is not so hard, through a series of interactive exercises about synchronization problems.",
    tags: ["React", "TypeScript", "TailwindCSS", "Firebase", "NextJS", "Netlify", "ShadcnUI"],
    image: ["/thinky1.webp", "/thinky2.webp", "/thinky3.webp", "/thinky4.webp", "/thinky5.webp", "/thinky6.webp", "/thinky7.webp"],
    githubLink: "https://github.com/orlifera/Thinky",
    demoLink: "https://prodotto.netlify.app/",
    wip: false,
  },
  {
    title: "Feeldive diving center",
    group: "other",
    description: "Modern website built for the diving center I work at. It features an e-commerce system to buy courses, and all other info about the center",
    tags: ["NextJS", "TailwindCSS", "ShadcnUI", "Stripe", "TypeScript"],
    image: ["/feeldive.webp", "/feeldive2.webp"],
    githubLink: "https://github.com/orlifera/feeldive",
    demoLink: "https://feeldive.netlify.app",
    wip: true,
  },
  {
    title: "GitHub Profile",
    group: "other",
    description: "Visit my GitHub profile to see more projects and code samples.",
    tags: ["GitHub", "Projects", "Code"],
    image: ["/look/github.webp"],
    githubLink: "https://github.com/orlifera",
    wip: false,
  },
];


export const projectGroups: { id: ProjectGroup; title: string; text: string }[] = [
  { id: "mac", title: "A room for my Mac", text: "I kept making small apps for my Mac, and most of them are named after something in an Italian home. Most of them now run on Windows too, still in beta. Pick one, or step inside and walk around." },
  { id: "parkito", title: "Parkito", text: "The startup where I work." },
  { id: "other", title: "And the rest", text: "My thesis, a diving center, and all my code." },
];

export const offers: OfferCardType[] = [
  {
    title: "Basic Website",
    description: "A complete web presence, in just three pages.",
    features: [
      "Minimal & modern design with animations",
      "Full responsiveness",
      "Up to 3 pages",
      "Performance optimization",
      "Accessibility compliance WCAG AAA",
      "Contact form",
    ],
    spotlightColor: "rgba(0, 229, 255, 0.2)",
    price: "From €350",
  },
  {
    title: "Website",
    description: "Everything in the Landing Page, scaled up to a full multi-page experience.",
    features: [
      "Everything included in Landing Page",
      "Up to 10 pages",
      "PostHog analytics integration",
      "Custom domain setup",
      "SEO optimization across all pages",
      "Multilingual support",
    ],
    spotlightColor: "rgba(196, 168, 130, 0.2)",
    price: "From €500"
  },
  {
    title: "Full-Stack Website",
    description: "The complete package — unlimited pages, database and content management built in.",
    features: [
      "Everything included in Website",
      "Unlimited pages",
      "Database connection & setup",
      "Content management system",
      "User authentication",
      "Custom API integrations",
    ],
    spotlightColor: "rgba(244, 114, 182, 0.2)",
    price: "From €1500"
  },
];

export const mobileOffers: OfferCardType[] = [
  {
    title: "Starter App",
    description: "A focused mobile app with the core screens your idea needs.",
    features: [
      "Up to 5 screens",
      "iOS & Android (React Native)",
      "Minimal & modern UI",
      "Full responsiveness across devices",
      "Basic navigation and routing",
      "App Store / Play Store submission",
    ],
    spotlightColor: "rgba(0, 229, 255, 0.2)",
    price: "From €500"
  },
  {
    title: "Basic App",
    description: "A complete app experience with backend and real-time features.",
    features: [
      "Everything in Starter App",
      "Unlimited screens",
      "Push notifications",
      "Authentication (email, social login)",
      "Supabase / Firebase backend integration",
      "Priority support",
    ],
    spotlightColor: "rgba(196, 168, 130, 0.2)",
    price: "From €1200"
  },
  {
    title: "Full-Stack App",
    description: "End-to-end product — app, backend, dashboard and content management.",
    features: [
      "Everything in Full App",
      "Custom requests"
    ],
    spotlightColor: "rgba(244, 114, 182, 0.2)",
  },
];

export const iconMap: Record<string, JSX.Element> = {
  html: <SiHtml5 />,
  css: <SiCss />,
  javascript: <SiReact />,
  react: <SiReact />,
  nextjs: <SiNextdotjs />,
  vite: <SiVite />,
  netlify: <SiNetlify />,
  shadcnui: <SiShadcnui />,
  firebase: <SiFirebase />,
  stripe: <SiStripe />,
  typescript: <SiTypescript />,
  tailwindcss: <SiTailwindcss />,
  html5: <SiHtml5 />,
  css3: <SiCss />,
  c: <SiC />,
  gnubash: <SiGnubash />,
  python: <SiPython />,
  git: <SiGit />,
  github: <SiGithub />,
  latex: <SiLatex />,
  typst: <SiTypst />,
  linux: <SiLinux />,
  npm: <SiNpm />,
  markdown: <SiMarkdown />,
  vscodeinsiders: <VscVscodeInsiders />,
  reactnative: <TbBrandReactNative />,
  expo: <SiExpo />,
  supabase: <SiSupabase />,
  uniwind: <SiTailwindcss />,
  swift: <SiSwift />,

};

export function getIcon(tag: string) {
  return iconMap[tag.toLowerCase()] || null;
}


export const experienceData: experienceType[] = [
  {
    year: "Nov, 2025 - Curr.",
    position: "Fullstack Developer",
    company: "Parkito.app",
    description: "I joined Parkito.app as a FrontEnd Developer, where I worked on the development of the company's website and its Mobile App system. I was responsible for the implementation of the website's user interface and the integration of the user interface and user experience with the company's app.",
    image: "/parkito.webp",
    logo: true,
    tags: ["Programming", "Typescript", "React", "NextJS", "TailwindCSS", "ShadcnUI", "Firebase", "Netlify", "API", "React Native"]
  },
  {
    year: "Jul, 2025",
    position: "Bachelor's Degree in Computer Science",
    company: "University of Padua",
    description: "Completed a Bachelor's degree in Computer Science with a thesis on Web Development, gaining knowledge in programming, algorithms, data structures, and more. Developed skills in problem-solving, critical thinking, and teamwork.",
    image: "/img_7993.webp",
    tags: ["Programming", "Algorithms", "Data Structures", "Problem-Solving", "Critical Thinking", "Teamwork"]
  },
  {
    year: "Apr, 2022 - Curr.",
    position: "Founder",
    company: "ML Tech",
    description: "Decided to take a leap and start my own business, specializing in custom-built PCs and accessories. Gained experience in entrepreneurship, marketing, and customer service.",
    image: "/mllogo.webp",
    logo: true,
    tags: ["Entrepreneurship", "Marketing", "Customer Service", "Leadership", "Business Development"]
  }, {
    year: "Jul, 2021",
    position: "High School Diploma",
    company: "Liceo Scientifico ISIS Follonica",
    description: "Completed a high school diploma in scientific studies, gaining knowledge in mathematics, physics, chemistry, and more. Developed skills in analytical thinking, research, and communication.",
    tags: ["Mathematics", "Physics", "Chemistry", "Analytical Thinking", "Research", "Communication"]
  }, {
    year: "Jun, 2019 - Curr.",
    position: "Divemaster and Deep scuba guide",
    company: "Feeldive Diving Center",
    description: "Growing up on the sea, I developed a passion for diving and underwater exploration. In 2019, I became a Divemaster and Deep scuba guide at Feeldive Diving Center, where I assist instructors in training and guiding certified divers on underwater excursions. This role has allowed me to combine my love for the ocean with my skills in leadership and communication, in addition to safety and responsibility.",
    image: "/uw.webp",
    tags: ["Customer Service", "Communication", "Safety Procedures"]
  },
]
