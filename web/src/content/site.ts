/** "/" on Firebase, "/freelance/" on GitHub Pages. The build picks the matching addresses. */
export const base = import.meta.env.BASE_URL;
const onPages = base !== "/";
export const demoUrl = (slug: string) => onPages ? `https://bhaveet007.github.io/${slug}/` : `https://bhaveet-${slug}.web.app`;
export const codeUrl = (slug: string) => `https://github.com/bhaveet007/${slug}`;

/** Names, links and page metadata. Change `url` here if the site moves. */
export const site = {
  url: onPages ? "https://bhaveet007.github.io/freelance" : "https://bhaveet-freelance.web.app",
  title: "Bhaveet Kumar, freelance backend and AI engineer",
  description: "I design and build backends, AI agents, real-time systems and billing for founders and product teams. Try live demos and outline your project in a minute.",
  name: "Bhaveet Kumar",
  email: "bhaveetkumar0@gmail.com",
  portfolio: "https://bhaveet007.github.io",
  github: "https://github.com/bhaveet007",
  linkedin: "https://www.linkedin.com/in/bhaveet-yadav-7777a0147",
  zone: "Asia/Kolkata",
};
