import {
   mobile,
   backend,
   creator,
   web,
   javascript,
   typescript,
   reactjs,
   tailwind,
   vue,
   nuxt,
   java,
   c,
   python,
   php,
   haskell,
   prolog,
   threejs,
   refactory,
   havering,
   exeter,
   twitter,
   spotify,
   shiplog,
   simulatedMotorsport,
   apexMotorsport,
   kokolina,
   pdfStudio,
   grandPrix,
   ipadDashboard,
   labCover,
   nodejs,
 } from "../assets";

 // Kaloyan's Lab lives on this same site: kaloyan.vercel.app/lab is
 // rewritten to the kaloyans-lab project (see vercel.json).
 export const LAB_URL = "/lab";
 
 export const navLinks = [
   {
     id: "about",
     title: "About",
   },
   {
     id: "work",
     title: "Work",
   },
   {
     id: "skills",
     title: "Skills",
   },
   {
     id: "projects",
     title: "Projects",
   },
   {
     id: "contact",
     title: "Contact",
   },
   {
     id: "lab",
     title: "Lab",
     href: "/lab",
   },
 ];
 
 // The projects section shows these GitHub repos, in this order, with their
 // live details from GitHub (see src/hooks/useGithubProjects.js). The first
 // one is shown as the large featured card. To change what's on the site,
 // edit this list: add a repo name, remove one, reorder.
 export const GITHUB_USER = "KaloyanG17";
 export const PORTFOLIO_REPOS = [
   "apex-motorsport",
   "kokolina",
   "pdf-studio",
   "shiplog",
   "iphonePorfolio",
   "ipad-dashboard",
   "Simulated-Motorsport",
 ];

 // Older work, shown as a compact list under the main projects.
 export const earlierProjects = [
   { name: "Twitter Clone", stack: "Vue 3 · Nuxt 3 · Prisma", repo: "twitter-clone", demo: "https://twitter-clone-kaloyang17.vercel.app", image: twitter },
   { name: "Spotify Clone", stack: "Vue 3 · Pinia · Tailwind", repo: "spotify-clone", demo: "https://spotify-clone-kaloyang17.vercel.app", image: spotify },
   { name: "This portfolio", stack: "React · Three.js · Tailwind", repo: "3d-website", demo: null, image: null },
 ];

 // Overview: what I focus on, the stack for each, and the projects that show it.
 const focusAreas = [
   {
     title: "Full-stack products",
     icon: web,
     blurb: "Shops, dashboards and tools built end to end: data, auth, payments, emails and the admin side.",
     stack: ["Next.js", "TypeScript", "Supabase", "PostgreSQL", "Stripe"],
     proof: [
       { name: "Kokolina", href: "#projects" },
       { name: "Shiplog", href: "#projects" },
     ],
   },
   {
     title: "Interfaces",
     icon: creator,
     blurb: "Fast, careful front ends with motion and detail, from editors to kiosk dashboards.",
     stack: ["React", "Vue", "Nuxt", "Tailwind CSS"],
     proof: [
       { name: "PDF Studio", href: "#projects" },
       { name: "iPad Dashboard", href: "#projects" },
     ],
   },
   {
     title: "Backend and APIs",
     icon: backend,
     blurb: "Services that hold up in production: REST APIs, WebSockets, signed webhooks and legacy systems.",
     stack: ["PHP", "Node.js", "NestJS", "MySQL"],
     proof: [
       { name: "Secure.bg", href: "#work" },
       { name: "PDF Studio", href: "#projects" },
     ],
   },
   {
     title: "3D and games",
     icon: mobile,
     blurb: "Real-time 3D in the browser: games, simulations and interactive pieces in Three.js.",
     stack: ["Three.js", "React Three Fiber", "TypeScript"],
     proof: [
       { name: "Simulated Motorsport", href: "#projects" },
       { name: "The Lab", href: LAB_URL },
     ],
   },
 ];

 // CV-style summary at the top of the Overview. Plain text on purpose: it's
 // what recruiters scan and search for.
 export const profile = {
   role: "Full-Stack Web Developer",
   headlineStack: ["TypeScript", "React", "Next.js", "Node.js", "PHP", "PostgreSQL", "Three.js"],
   summary:
     "Full-stack web developer with a BSc in Computer Science from the University of Exeter, working professionally on production web applications in JavaScript and PHP since January 2025. I build products end to end in TypeScript, React and Next.js: REST APIs and WebSockets, PostgreSQL and MySQL databases, Stripe payments, authentication, signed webhooks and serverless deployments on Vercel, plus real-time 3D and games with Three.js.",
   glance: [
     { label: "Current role", value: "Web Developer, Secure.bg", detail: "Jan 2025 – present" },
     { label: "Education", value: "BSc Computer Science", detail: "University of Exeter, 2021 – 2024" },
     { label: "Core stack", value: "TypeScript · React · Next.js · Node.js · PHP" },
     { label: "Data and cloud", value: "PostgreSQL · MySQL · Supabase · Vercel" },
     { label: "Languages", value: "English · Bulgarian" },
   ],
 };

 // Skills, grouped the way job ads list them. Every item is used in my work
 // or in a project on this site.
 export const skillGroups = [
   {
     title: "Languages",
     items: ["TypeScript", "JavaScript", "PHP", "SQL", "HTML5", "CSS3", "Python", "Java", "C", "Haskell", "Prolog"],
   },
   {
     title: "Frontend",
     items: ["React", "Next.js", "Vue 3", "Nuxt 3", "Tailwind CSS", "Pinia", "Framer Motion", "jQuery", "AJAX", "Responsive design", "Accessibility"],
   },
   {
     title: "Backend and APIs",
     items: ["Node.js", "NestJS", "REST APIs", "WebSockets", "Webhooks (HMAC)", "Serverless functions", "Prisma", "Authentication"],
   },
   {
     title: "Databases and cloud",
     items: ["PostgreSQL", "MySQL", "Supabase", "MongoDB", "Vercel", "Cloudinary"],
   },
   {
     title: "Integrations",
     items: ["Stripe", "GitHub Apps", "Spotify API", "Resend (email)", "Gemini AI", "Tesseract OCR", "pdf.js / pdf-lib"],
   },
   {
     title: "3D and graphics",
     items: ["Three.js", "React Three Fiber", "WebGL", "Brain.js", "Game development"],
   },
   {
     title: "Tools and practices",
     items: ["Git", "GitHub Actions (CI)", "Vitest", "Docker", "Figma", "i18n", "Legacy migration (Vue 2→3, Nuxt 2→3)"],
   },
 ];

 // Core tools shown as icon tiles above the skills list. invert: true turns
 // a black logo white so it shows on the dark tile.
 const technologies = [
   { name: "TypeScript", icon: typescript },
   { name: "JavaScript", icon: javascript },
   { name: "React", icon: reactjs },
   { name: "Node.js", icon: nodejs },
   { name: "PHP", icon: php },
   { name: "Three.js", icon: threejs, invert: true },
   { name: "Tailwind CSS", icon: tailwind },
 ];

 // Newest first. start/end are "YYYY-MM"; end: null means current.
 const experiences = [
   {
     title: "Web Developer",
     company_name: "Secure.bg",
     type: "Work",
     icon: web,
     iconBg: "#E6DEDD",
     start: "2025-01",
     end: null,
     points: [
       "Full-stack web development with JavaScript and PHP",
       "Building and maintaining web applications with jQuery, AJAX and MySQL",
       "Working with REST APIs, WebSockets and legacy system maintenance",
     ],
     tags: ["JavaScript", "PHP", "MySQL", "jQuery", "REST", "WebSockets"],
   },
   {
     title: "BSc Computer Science",
     company_name: "University of Exeter",
     type: "Education",
     icon: exeter,
     iconBg: "#E6DEDD",
     start: "2021-09",
     end: "2024-07",
     points: [
       "Every year completed with Upper Second-Class (2:1) results",
       "Dissertation: an AI-driven 3D motorsport race simulation (Three.js, neural networks)",
       "Modules across software engineering, AI, databases and functional and logic programming",
     ],
     tags: ["Three.js", "AI", "Java", "Haskell", "Prolog", "SQL"],
     link: { label: "See the dissertation project", href: "https://simulated-motorsport.vercel.app" },
   },
   {
     title: "Summer Internship",
     company_name: "Refactory BG",
     type: "Internship",
     icon: refactory,
     iconBg: "#E6DEDD",
     start: "2023-05",
     end: "2023-08",
     points: [
       "Migrated projects from Vue 2 to Vue 3 and Nuxt 2 to Nuxt 3",
       "Upgraded older Angular 7 and Electron 3 projects to newer versions",
       "Worked with Vue, Nuxt and virtual machines in a production team",
     ],
     tags: ["Vue 3", "Nuxt 3", "Angular", "Electron"],
   },
   {
     title: "A Levels",
     company_name: "Havering Sixth Form College",
     type: "Education",
     icon: havering,
     iconBg: "#E6DEDD",
     start: "2019-09",
     end: "2021-07",
     points: ["A in Maths", "B in Computer Science", "C in Further Maths"],
     tags: ["Maths", "Computer Science", "Further Maths"],
   },
 ];

 // (Kaloyan's Lab has its own section, src/components/Lab.jsx.)

 // Curated details for repos shown from GitHub: a better name, description,
 // tags or a cover image. Repos without an entry use their GitHub details.
 export const projectOverrides = {
   "apex-motorsport": {
     name: "Apex Motorsport",
     kind: "Full-stack",
     description:
       "F1, F2 and F3 news from 15 publisher feeds, de-duplicated and tagged by driver, team and race, next to results, standings, live timing and a 3D garage. Built in two days with a team of 8 coordinated AI agents.",
     tags: ["Next.js", "Prisma", "Postgres"],
     image: apexMotorsport,
     demo_link: "https://apex-motorsport-kg.vercel.app",
     deck: "https://github.com/KaloyanG17/apex-motorsport/blob/main/docs/deck.pdf",
   },
   kokolina: {
     name: "Kokolina",
     kind: "E-commerce",
     description:
       "A bilingual (Bulgarian / English) denim shop I designed and built end to end: Stripe checkout with signed, idempotent webhooks, per-size stock, refunds, order emails and an admin dashboard.",
     tags: ["Next.js", "Supabase", "Stripe"],
     image: kokolina,
     demo_link: "https://kokolina.vercel.app",
     // client work: the repo is private, so the card has no Code button
     private: true,
   },
   "pdf-studio": {
     name: "PDF Studio",
     kind: "Tool",
     description:
       "Edit and translate invoice PDFs between Bulgarian and English without breaking the layout: retype lines in the original font, keep tables aligned, redact for real and OCR scans.",
     tags: ["React", "NestJS", "OCR"],
     image: pdfStudio,
   },
   shiplog: {
     name: "Shiplog",
     kind: "Dev tool",
     description:
       "A dev board that keeps itself in sync with GitHub: issues become kanban cards, pull requests move them, and an AI journal writes up each day. Projects get a public roadmap and changelog.",
     tags: ["Next.js", "TypeScript", "PostgreSQL"],
     image: shiplog,
   },
   iphonePorfolio: {
     name: "KG Grand Prix",
     kind: "3D",
     description:
       "A portfolio you play: a 3D phone modelled entirely in code that you can spin, unlock and use, with a racing game inside that drives one lap of my career.",
     tags: ["Three.js", "Next.js", "TypeScript"],
     image: grandPrix,
     demo_link: "https://iphoneporfolio.vercel.app",
   },
   "ipad-dashboard": {
     name: "iPad Dashboard",
     kind: "Smart home",
     description:
       "A smart-home wall panel for a 2013 iPad stuck on iOS 12: Govee lights that pulse to Spotify, weather and uptime, all in plain ES5 with Vercel Functions and Supabase.",
     tags: ["JavaScript", "Vercel", "Supabase"],
     image: ipadDashboard,
     deck: "https://github.com/KaloyanG17/ipad-dashboard/blob/main/docs/deck.pdf",
   },
   "Simulated-Motorsport": {
     name: "Simulated Motorsport",
     kind: "Dissertation",
     description:
       "My BSc dissertation, rebuilt: a 3D race where 20 AI cars take their own lines, slipstream and overtake, and a Brain.js neural network calls every pit stop and tyre. A TV-style timing tower, track map and strategy feed let you follow it all.",
     tags: ["Three.js", "JavaScript", "Neural Networks"],
     image: simulatedMotorsport,
   },
   "kaloyans-lab": {
     name: "Kaloyan's Lab",
     kind: "Playground",
     description:
       "My playground for small, polished games and interactive studies, in a Swiss ink style of its own. First up: an honest 3D shell game.",
     tags: ["Next.js", "React Three Fiber", "TypeScript"],
     image: labCover,
     demo_link: LAB_URL,
   },
 };

 // Shown while GitHub loads, or if it can't be reached.
 const TAG_COLORS = ["blue-text-gradient", "green-text-gradient", "pink-text-gradient"];
 const DEMOS = {
   kokolina: "https://kokolina.vercel.app",
   "pdf-studio": "https://pdf-studio-liart-two.vercel.app",
   shiplog: "https://shiplog-silk.vercel.app",
   "ipad-dashboard": "https://kaloyan-ipad.vercel.app/?demo",
   "Simulated-Motorsport": "https://simulated-motorsport.vercel.app",
 };
 const projects = PORTFOLIO_REPOS.map((repo) => {
   const { tags, demo_link, private: closed, ...rest } = projectOverrides[repo];
   return {
     ...rest,
     tags: tags.map((name, i) => ({ name, color: TAG_COLORS[i % TAG_COLORS.length] })),
     source_code_link: closed ? null : `https://github.com/${GITHUB_USER}/${repo}`,
     demo_link: demo_link ?? DEMOS[repo] ?? null,
   };
 });

 export { focusAreas, technologies, experiences, projects };
