import { links } from "./site";

export const site = {
  name: "Seeam Ahmod",
  lang: "en",
  dir: "ltr" as const,
  locale: "en_US",
  /** 1200x630 share image in /public */
  image: "/og.jpg",
};

const named = (topic: string) => `${site.name} | ${topic}`;

/** Every real URL. The build pre-renders each one and lists it in the sitemap. */
export const pages = [
  {
    path: "/",
    title: named("Product designer and design engineer"),
    description: "Seeam Ahmod designs SaaS products and websites and writes the front-end code. Based in Dhaka, Bangladesh, working with founders worldwide.",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Person",
        name: "Seeam Ahmod",
        jobTitle: "Product designer and design engineer",
        address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
        worksFor: { "@type": "Organization", name: "ZynexLab", url: links.zynexlab },
        sameAs: [links.linkedin, links.dribbble, links.behance, links.github],
      },
    ],
  },
];
