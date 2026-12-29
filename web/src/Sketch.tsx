import type { DemoId } from "./content/demos.ts";

/** Line drawings that explain each product until a real screenshot is added. They show the idea, not the interface. */
const drawings: Record<DemoId, React.ReactNode> = {
  relayflow: <>
    <path className="l" d="M70 200h70M210 200h50c30 0 20-90 50-90h40M260 200c30 0 20 90 50 90h40M430 110h40c30 0 20 90 50 90h20M430 290h40c30 0 20-90 50-90" />
    <circle className="k" cx="52" cy="200" r="18" /><rect className="p" x="140" y="170" width="70" height="60" /><rect className="p" x="350" y="80" width="80" height="60" />
    <rect className="y" x="350" y="260" width="80" height="60" /><path className="l" d="M376 276l28 28m0-28l-28 28" /><path className="l" d="M390 335c0 34-46 34-46 4v-8m-9 10l9-11 10 10" />
    <circle className="p" cx="560" cy="200" r="22" /><path className="l" d="M550 200l8 8 14-16" /><path className="l" d="M158 200h34M368 110h44" />
  </>,
  fleetline: <>
    <path className="f" d="M0 90h640M0 190h640M0 310h640M90 0v400M230 0v400M390 0v400M530 0v400M0 360L300 0" />
    <path className="l" d="M90 310h140v-120h160V90h140" /><path className="l dash" d="M390 190v120h140" />
    <circle className="k" cx="90" cy="310" r="10" /><rect className="k" x="520" y="80" width="20" height="20" /><rect className="k" x="520" y="300" width="20" height="20" />
    <circle className="y" cx="306" cy="190" r="24" /><path className="k" d="M298 180l18 10-18 10z" /><circle className="p" cx="230" cy="90" r="16" /><path className="k" d="M225 83l12 7-12 7z" />
  </>,
  meterly: <>
    <g className="ticks">{Array.from({ length: 26 }, (_, i) => <rect key={i} className={i > 18 ? "y" : "k"} x={50 + i * 11} y={310 - 30 - ((i * 37) % 11) * 5 - i * 5} width="6" height={30 + ((i * 37) % 11) * 5 + i * 5} />)}</g>
    <path className="l" d="M40 312h300" /><path className="l" d="M350 200h50m-12-10l12 10-12 10" />
    <path className="p" d="M420 70h160v260l-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12z" /><path className="l" d="M445 110h60M445 150h40M445 185h50M445 220h34M535 150h22M540 185h17M530 220h27" /><path className="l heavy" d="M445 265h112" />
  </>,
  answerdesk: <>
    <path className="p" d="M50 70h250v70H120l-26 26v-26H50z" /><path className="l" d="M74 96h170M74 116h110" />
    <path className="y" d="M170 200h270v110H410v26l-26-26H170z" /><path className="l" d="M194 228h200M194 250h220M194 272h120" /><circle className="k" cx="334" cy="272" r="9" />
    <path className="l dash" d="M343 268C420 230 440 180 470 150" /><path className="p" d="M470 60h110v140H470z" /><path className="l" d="M488 85h74M488 105h60M488 155h74M488 175h40" /><path className="l heavy" d="M488 130h74" />
    <circle className="p" cx="520" cy="290" r="26" /><path className="l" d="M508 290l9 9 16-18" />
  </>,
  querykite: <>
    <path className="p" d="M50 60h330v56H50z" /><path className="l" d="M74 88h180M264 74v28" /><path className="l" d="M215 116v40m-10-12l10 12 10-12" />
    <path className="f2" d="M50 180h200v150H50z" /><path className="l" d="M70 206h50M70 230h120M86 254h90M70 278h40M86 302h110" /><path className="l" d="M262 255h40m-12-10l12 10-12 10" />
    <path className="l" d="M330 330h260" /><rect className="k" x="345" y="250" width="36" height="80" /><rect className="k" x="395" y="215" width="36" height="115" /><rect className="y" x="445" y="140" width="36" height="190" /><rect className="k" x="495" y="190" width="36" height="140" /><rect className="k" x="545" y="230" width="36" height="100" />
  </>,
};
export const Sketch = ({ id }: { id: DemoId }) => <svg className="sketch" viewBox="0 0 640 400" aria-hidden="true">{drawings[id]}</svg>;
