import alvor from "../assets/work/alvor.webp";
import astral from "../assets/work/astral.webp";
import bytetask from "../assets/work/bytetask.webp";
import halden from "../assets/work/halden.webp";
import nexra from "../assets/work/nexra.webp";
import overspin from "../assets/work/overspin.webp";
import rubiks from "../assets/work/rubiks.webp";
import veritas from "../assets/work/veritas.webp";

export type Project = {
  title: string;
  kind: string;
  year: string;
  body: string;
  image: string;
  link: { label: string; href: string };
};

const live = (href: string) => ({ label: "Visit the live site", href });
const shot = (href: string) => ({ label: "See it on Dribbble", href });

export const projects: Project[] = [
  {
    title: "Overspin",
    kind: "Tennis academy website",
    year: "2026",
    body: "A motion-rich site for a tennis club in Valencia, with junior, adult and high-performance programmes.",
    image: overspin,
    link: live("https://overspin.vercel.app"),
  },
  {
    title: "Halden",
    kind: "Fintech website",
    year: "2026",
    body: "Business banking for UK freelancers. Invoices, receipts and tax explained calmly, on one page.",
    image: halden,
    link: live("https://halden-seven-dun.vercel.app"),
  },
  {
    title: "Nexra",
    kind: "AI product website",
    year: "2026",
    body: "AI agents for operations teams. The page shows what each agent does before it asks for a sign-up.",
    image: nexra,
    link: live("https://nexra-beta.vercel.app"),
  },
  {
    title: "Rubiks",
    kind: "Template marketplace",
    year: "2026",
    body: "A marketplace for Webflow, Framer and Figma templates, built around fast browsing and honest previews.",
    image: rubiks,
    link: live("https://rubiks-template-marketplace.vercel.app"),
  },
  {
    title: "Astrál Beauty",
    kind: "Beauty e-commerce",
    year: "2025",
    body: "A skincare storefront from first swatch to checkout, with product discovery and a cart that stays out of the way.",
    image: astral,
    link: live("https://astral-beauty.vercel.app"),
  },
  {
    title: "Alvor",
    kind: "Real estate website",
    year: "2026",
    body: "Lisbon homes, browsed by neighbourhood first. Editorial photography does most of the talking.",
    image: alvor,
    link: shot("https://dribbble.com/shots/27946086-Alvor-Lisbon-Real-Estate-Website"),
  },
  {
    title: "Veritas Legal",
    kind: "Law firm website",
    year: "2026",
    body: "A law firm site that reads like a conversation, with clear pricing where most firms hide it.",
    image: veritas,
    link: live("https://veritas-legal-iota.vercel.app"),
  },
  {
    title: "ByteTask",
    kind: "SaaS dashboard",
    year: "2025",
    body: "Stand-ups, check-ins, tasks and meetings for one office, in one workspace with one set of components.",
    image: bytetask,
    link: shot("https://dribbble.com/shots/26923761-ByteTask-Office-Management-SaaS-Product"),
  },
];
