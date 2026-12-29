import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./App.tsx";
import { services } from "./content/copy.ts";
import { demos } from "./content/demos.ts";
import { base, site } from "./content/site.ts";

export { base, demos, site };
export const html = () => renderToString(<StrictMode><App /></StrictMode>);
export const jsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Person", "@id": `${site.url}/#person`, name: site.name, jobTitle: "Principal Software Engineer", url: site.url, email: `mailto:${site.email}`, sameAs: [site.portfolio, site.github, site.linkedin], address: { "@type": "PostalAddress", addressRegion: "Delhi NCR", addressCountry: "IN" }, knowsAbout: ["Backend development", "Distributed systems", "AI agents", "Go", "Node.js", "TypeScript", "Kafka", "PostgreSQL"] },
    { "@type": "Service", "@id": `${site.url}/#service`, name: "Freelance backend and AI engineering", description: site.description, url: site.url, provider: { "@id": `${site.url}/#person` }, areaServed: "Worldwide", hasOfferCatalog: { "@type": "OfferCatalog", name: "Services", itemListElement: services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, description: s.get } })) } },
    { "@type": "WebSite", name: site.title, url: site.url, inLanguage: "en" },
  ],
});
