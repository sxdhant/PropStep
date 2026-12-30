import Image from "next/image";
import Link from "next/link";
import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { photoSrc, type Ratio } from "@/lib/img";
import ClampText from "./ClampText";

/* ---------- Brand ----------
   Recreated from the supplied Propstep logo artwork: the house mark is clean geometry fitted to the
   artwork (true arcs, same pitch and proportions); the wordmark is a sub-pixel trace of the original letterforms.
   Orange is fixed; the "step" square and the wordmark use currentColor, so the logo is navy on light
   backgrounds and white on dark ones. Coordinates share the artwork's grid (mark = 63 × 62). */
export const LOGO_ORANGE = "#F17202";
export const MARK_PATH = "M30.52 -0.02Q31.22 -0.59 31.92 -0.02L62.12 24.6Q62.82 25.16 62.82 26.06L62.82 61.11Q62.82 61.91 62.02 61.91L22.86 61.91Q22.06 61.91 22.12 61.11L23.06 48.92Q23.12 48.12 23.92 48.12L35.1 48.12A11.8 11.8 0 0 0 46.9 36.32L46.9 33.15A10 10 0 0 0 36.9 23.15L17.89 23.15Q17.09 23.15 17 23.95L15.29 39.65Q15.2 40.45 14.4 40.45L0.55 40.45Q-0.25 40.45 -0.25 39.65L-0.25 25.96Q-0.25 25.06 0.45 24.49Z";
export const STEP_PATH = "M-0.25 48.86Q-0.25 48.06 0.55 48.06L13.43 48.06Q14.23 48.06 14.16 48.86L13.01 61.1Q12.94 61.9 12.14 61.9L0.55 61.9Q-0.25 61.9 -0.25 61.1Z";
export const WORDMARK_PATH =
  "M232 2.4Q230.5 2.41 230 2.69Q229.5 2.98 229.39 3.24Q229.28 3.5 229.25 9.5Q229.23 15.5 228.86 16.03Q228.5 16.55 227 16.56Q225.5 16.58 225.21 17.04Q224.92 17.5 224.94 19Q224.96 20.5 225.23 20.82Q225.5 21.13 227 21.14Q228.5 21.15 228.74 21.33Q228.97 21.5 229.11 22Q229.26 22.5 229.35 27.5Q229.43 32.5 229.75 34Q230.06 35.5 231.12 37.5Q232.18 39.5 233.34 40.71Q234.5 41.92 236 42.91Q237.5 43.89 239 44.43Q240.5 44.96 242 45.06Q243.5 45.16 243.74 44.83Q243.98 44.5 243.98 43Q243.98 41.5 243.81 41Q243.64 40.5 242.07 40.17Q240.5 39.84 239.5 39.29Q238.5 38.75 237.34 37.62Q236.19 36.5 235.63 35.5Q235.07 34.5 234.67 32.5Q234.27 30.5 234.27 26.5Q234.27 22.5 234.39 22.08Q234.5 21.67 235 21.42Q235.5 21.17 237.5 21.12Q239.5 21.06 239.75 20.78Q239.99 20.5 240.02 19Q240.04 17.5 239.77 17.09Q239.5 16.67 237.5 16.6Q235.5 16.53 235 16.23Q234.5 15.93 234.39 15.22Q234.27 14.5 234.26 9Q234.25 3.5 233.88 2.95Q233.5 2.39 232 2.4ZM99 16.11Q97.5 16.23 96 16.68Q94.5 17.13 93.5 17.65Q92.5 18.18 91.67 18.84Q90.84 19.5 89.45 21Q88.07 22.5 87.12 24.5Q86.17 26.5 85.96 28.5Q85.75 30.5 85.75 45Q85.75 59.5 85.77 60Q85.8 60.5 86.15 60.81Q86.5 61.12 88 61.13Q89.5 61.14 90 61Q90.5 60.87 90.65 60.68Q90.8 60.5 90.83 52Q90.86 43.5 91.13 43Q91.39 42.5 92.45 43.11Q93.5 43.72 95 44.31Q96.5 44.91 98.5 45.11Q100.5 45.31 102.5 45.05Q104.5 44.78 106.5 43.83Q108.5 42.88 109.82 41.69Q111.14 40.5 111.97 39.5Q112.8 38.5 113.33 37.5Q113.86 36.5 114.35 35Q114.84 33.5 114.79 30.5Q114.74 27.5 114.22 26Q113.7 24.5 112.75 23Q111.8 21.5 111.15 20.81Q110.5 20.11 108.5 18.73Q106.5 17.36 105 16.85Q103.5 16.35 102 16.17Q100.5 15.99 99 16.11ZM147.5 16.16Q146.5 16.32 145 16.8Q143.5 17.29 142 18.2Q140.5 19.11 138.94 20.81Q137.39 22.5 136.79 23.5Q136.2 24.5 135.7 26Q135.19 27.5 135.08 29Q134.96 30.5 135.03 32Q135.1 33.5 135.58 35Q136.05 36.5 136.57 37.5Q137.09 38.5 138.3 39.88Q139.5 41.25 140.5 42.1Q141.5 42.96 142.5 43.49Q143.5 44.02 145 44.51Q146.5 45.01 148 45.16Q149.5 45.31 151.5 45.1Q153.5 44.88 155 44.27Q156.5 43.67 158 42.58Q159.5 41.5 161.1 39.5Q162.7 37.5 163.3 36Q163.9 34.5 163.99 32.5Q164.08 30.5 163.93 28.5Q163.78 26.5 162.82 24.5Q161.86 22.5 160.68 21.2Q159.5 19.9 158.5 19.08Q157.5 18.26 156.5 17.72Q155.5 17.18 153.5 16.62Q151.5 16.07 150 16.04Q148.5 16.01 147.5 16.16ZM180.5 16.2Q179.5 16.38 177.5 17.17Q175.5 17.95 173.85 19.23Q172.2 20.5 171.76 21Q171.32 21.5 170.41 23.03Q169.5 24.56 168.85 26.53Q168.2 28.5 168.15 44Q168.1 59.5 168.12 60Q168.13 60.5 168.32 60.73Q168.5 60.95 170.5 61.04Q172.5 61.12 172.8 60.81Q173.1 60.5 173.13 52Q173.15 43.5 173.33 42.91Q173.5 42.32 175 43.14Q176.5 43.96 178 44.47Q179.5 44.99 181 45.15Q182.5 45.31 184.5 45.12Q186.5 44.93 188 44.36Q189.5 43.79 191.5 42.26Q193.5 40.73 194.67 39.12Q195.84 37.5 196.41 36Q196.98 34.5 197.18 32.5Q197.38 30.5 197.13 28.5Q196.89 26.5 195.94 24.5Q194.99 22.5 194.24 21.61Q193.5 20.72 192 19.43Q190.5 18.14 189.5 17.62Q188.5 17.1 186.5 16.57Q184.5 16.05 183 16.03Q181.5 16.02 180.5 16.2ZM210.5 16.14Q208.5 16.25 206.5 17.17Q204.5 18.08 203.29 19.29Q202.09 20.5 201.6 21.5Q201.11 22.5 201.03 23Q200.95 23.5 201.06 25Q201.17 26.5 201.67 27.5Q202.17 28.5 203.33 29.53Q204.5 30.57 206 31.21Q207.5 31.86 210.5 31.99Q213.5 32.12 215 32.68Q216.5 33.23 217.09 33.87Q217.68 34.5 217.85 35Q218.01 35.5 217.99 36.5Q217.96 37.5 217.6 38Q217.24 38.5 216.37 39.18Q215.5 39.86 213.5 40.07Q211.5 40.29 209.5 40.02Q207.5 39.75 206.75 39.13Q206 38.5 205.48 37.5Q204.96 36.5 204.73 36.35Q204.5 36.2 203 36.18Q201.5 36.16 201 36.3Q200.5 36.43 200.39 36.97Q200.28 37.5 200.78 39Q201.29 40.5 202.13 41.5Q202.97 42.5 203.73 43.08Q204.5 43.67 206 44.3Q207.5 44.92 208.5 45.05Q209.5 45.18 211 45.23Q212.5 45.28 214 45.11Q215.5 44.94 217 44.38Q218.5 43.81 219.5 43.04Q220.5 42.27 221.25 41.38Q222 40.5 222.46 39.5Q222.92 38.5 222.98 38Q223.04 37.5 222.9 35.5Q222.76 33.5 222.21 32.5Q221.66 31.5 221.08 30.85Q220.5 30.19 219 29.22Q217.5 28.25 215.5 27.74Q213.5 27.23 211 27.07Q208.5 26.92 208.01 26.71Q207.51 26.5 206.91 26Q206.31 25.5 206.15 25Q205.98 24.5 206.01 24Q206.03 23.5 206.42 23Q206.8 22.5 207.65 21.9Q208.5 21.31 209.5 21.13Q210.5 20.96 212 21.08Q213.5 21.2 214.5 21.79Q215.5 22.39 216.05 23.45Q216.59 24.5 217.05 24.74Q217.5 24.97 219 24.97Q220.5 24.97 221 24.73Q221.5 24.5 221.46 24Q221.43 23.5 221.18 22.5Q220.93 21.5 220.29 20.5Q219.65 19.5 219.08 18.95Q218.5 18.4 217.5 17.76Q216.5 17.12 214.5 16.58Q212.5 16.03 210.5 16.14ZM257.5 16.19Q256.5 16.37 255 16.87Q253.5 17.38 252 18.31Q250.5 19.25 249.38 20.37Q248.26 21.5 247.88 22.07Q247.5 22.65 246.97 23.57Q246.43 24.5 245.92 26Q245.4 27.5 245.24 29Q245.07 30.5 245.19 32Q245.3 33.5 245.76 35Q246.22 36.5 246.75 37.5Q247.28 38.5 248.08 39.5Q248.88 40.5 250.19 41.69Q251.5 42.87 252.5 43.43Q253.5 43.98 255 44.49Q256.5 44.99 258 45.15Q259.5 45.31 261.5 45.11Q263.5 44.91 265 44.26Q266.5 43.61 268 42.41Q269.5 41.22 270.6 39.86Q271.7 38.5 272.2 37.5Q272.71 36.5 272.72 36Q272.74 35.5 272.12 35.35Q271.5 35.2 270 35.2Q268.5 35.2 268 35.4Q267.5 35.61 266.79 36.56Q266.08 37.5 265.29 38.25Q264.5 38.99 263.5 39.5Q262.5 40.01 261.5 40.13Q260.5 40.26 259 40.19Q257.5 40.12 257 40.03Q256.5 39.93 255.5 39.43Q254.5 38.92 253.25 37.71Q251.99 36.5 251.45 35.5Q250.91 34.5 250.79 34Q250.66 33.5 250.82 33Q250.97 32.5 251.24 32.34Q251.5 32.18 253 32Q254.5 31.82 255.5 31.45Q256.5 31.08 257.5 31Q258.5 30.91 259.5 30.55Q260.5 30.19 262 30Q263.5 29.81 264.5 29.45Q265.5 29.09 266.5 28.99Q267.5 28.89 268.5 28.55Q269.5 28.2 271 28Q272.5 27.8 272.65 27.65Q272.81 27.5 272.9 27Q272.99 26.5 272.84 25.5Q272.7 24.5 272.2 23.5Q271.69 22.5 270.6 21.22Q269.5 19.93 268.5 19.12Q267.5 18.31 266.5 17.76Q265.5 17.2 263.5 16.63Q261.5 16.05 260 16.04Q258.5 16.02 257.5 16.19ZM289 16.23Q287.5 16.47 286.5 16.77Q285.5 17.08 284.5 17.58Q283.5 18.08 282.06 19.29Q280.62 20.5 279.43 22Q278.23 23.5 277.63 25Q277.02 26.5 276.74 28.5Q276.45 30.5 276.45 45Q276.45 59.5 276.48 60Q276.52 60.5 277.01 60.81Q277.5 61.12 279 61.13Q280.5 61.14 280.98 60.82Q281.45 60.5 281.49 52Q281.52 43.5 282.01 43.06Q282.5 42.61 283.5 43.22Q284.5 43.83 286 44.39Q287.5 44.94 289 45.12Q290.5 45.29 292.5 45.13Q294.5 44.97 296 44.45Q297.5 43.93 299 42.95Q300.5 41.97 301.7 40.74Q302.91 39.5 303.8 38Q304.69 36.5 305.25 34.5Q305.8 32.5 305.83 31Q305.87 29.5 305.4 27.5Q304.94 25.5 304.44 24.5Q303.95 23.5 302.73 21.88Q301.5 20.26 300 19.13Q298.5 18.01 296.5 17.2Q294.5 16.4 292.5 16.2Q290.5 16 289 16.23ZM120 16.68Q119.5 16.81 119.3 17.15Q119.11 17.5 119.1 30.5Q119.1 43.5 119.3 44.09Q119.5 44.68 121.5 44.76Q123.5 44.85 123.72 44.67Q123.93 44.5 124.05 44Q124.18 43.5 124.19 37Q124.2 30.5 124.6 29Q125.01 27.5 125.54 26.5Q126.07 25.5 127.28 24.29Q128.5 23.07 129.5 22.55Q130.5 22.03 132 21.68Q133.5 21.33 133.68 20.92Q133.86 20.5 133.87 19Q133.88 17.5 133.69 17.16Q133.5 16.82 133 16.72Q132.5 16.63 131 16.89Q129.5 17.15 127 18.36Q124.5 19.57 124.33 18.53Q124.16 17.5 123.83 17.05Q123.5 16.6 122 16.58Q120.5 16.55 120 16.68ZM96.32 21.83Q97.14 21.5 97.82 21.27Q98.5 21.04 100 21.02Q101.5 21 102 21.06Q102.5 21.12 103.5 21.53Q104.5 21.94 105.5 22.57Q106.5 23.21 107.13 23.86Q107.75 24.5 108.35 25.5Q108.95 26.5 109.33 27.5Q109.72 28.5 109.76 30.5Q109.79 32.5 109.25 34Q108.71 35.5 107.35 37Q106 38.5 104.75 39.21Q103.5 39.93 101.5 40.09Q99.5 40.26 98 39.98Q96.5 39.7 94.95 38.6Q93.4 37.5 92.69 36.5Q91.97 35.5 91.5 34.5Q91.03 33.5 91 31Q90.97 28.5 91.04 28Q91.11 27.5 91.6 26.5Q92.08 25.5 93.29 24.21Q94.5 22.93 95 22.54Q95.5 22.15 96.32 21.83ZM145 22.3Q146.5 21.5 147.5 21.25Q148.5 20.99 150 21.03Q151.5 21.06 153 21.65Q154.5 22.24 155.75 23.37Q156.99 24.5 157.39 25Q157.79 25.5 158.28 26.5Q158.77 27.5 158.87 30Q158.98 32.5 158.92 33Q158.86 33.5 158.4 34.5Q157.94 35.5 157.22 36.47Q156.5 37.43 155.88 37.97Q155.26 38.5 153.88 39.25Q152.5 40 151.5 40.13Q150.5 40.25 149 40.2Q147.5 40.14 147 40.05Q146.5 39.96 145.5 39.47Q144.5 38.98 142.81 37.24Q141.12 35.5 141.01 35Q140.9 34.5 140.59 34Q140.28 33.5 140.15 32.5Q140.01 31.5 140.05 30Q140.1 28.5 140.77 27Q141.44 25.5 142.47 24.3Q143.5 23.09 145 22.3ZM179.1 21.73Q179.69 21.5 180.6 21.25Q181.5 21 183 21.02Q184.5 21.04 186 21.57Q187.5 22.11 189 23.52Q190.5 24.93 191.22 26.21Q191.94 27.5 192.07 29.5Q192.21 31.5 191.94 33Q191.67 34.5 190.68 36Q189.69 37.5 188.1 38.62Q186.5 39.74 185 40Q183.5 40.26 181.5 40.09Q179.5 39.91 178.5 39.4Q177.5 38.88 177 38.45Q176.5 38.03 175.79 37.27Q175.07 36.5 174.53 35.5Q173.99 34.5 173.65 33.5Q173.3 32.5 173.23 31.5Q173.15 30.5 173.29 29.5Q173.44 28.5 173.77 27.5Q174.1 26.5 174.72 25.5Q175.35 24.5 175.92 23.89Q176.5 23.29 177.5 22.62Q178.5 21.96 179.1 21.73ZM255.08 22.36Q256.66 21.5 257.08 21.31Q257.5 21.11 258.5 21.03Q259.5 20.96 261 21.15Q262.5 21.34 264 22.25Q265.5 23.17 265.78 23.84Q266.07 24.5 265.78 24.68Q265.5 24.85 264.5 24.99Q263.5 25.13 262.5 25.47Q261.5 25.82 260 26.03Q258.5 26.25 258 26.48Q257.5 26.71 256 26.91Q254.5 27.12 253 27.52Q251.5 27.92 251.21 27.71Q250.92 27.5 250.98 27Q251.04 26.5 251.66 25.5Q252.28 24.5 252.89 23.86Q253.5 23.22 255.08 22.36ZM287.24 21.79Q287.97 21.5 288.74 21.26Q289.5 21.03 291 21.02Q292.5 21.01 294 21.5Q295.5 22 296.56 22.75Q297.63 23.5 298.74 25Q299.86 26.5 300.35 28.5Q300.84 30.5 300.75 31.5Q300.65 32.5 300.3 33.5Q299.95 34.5 299.41 35.5Q298.87 36.5 298.19 37.23Q297.5 37.97 296 38.92Q294.5 39.87 292.5 40.07Q290.5 40.27 289 40.03Q287.5 39.79 286 38.81Q284.5 37.83 283.91 37.17Q283.32 36.5 282.73 35.5Q282.14 34.5 281.84 32.5Q281.54 30.5 281.95 28.5Q282.37 26.5 283.54 25Q284.71 23.5 285.6 22.79Q286.5 22.07 287.24 21.79Z";

/** House mark only (square icon uses, e.g. favicons, avatars). */
export function LogoMark({ className = "brand__mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="-0.5 -0.5 64 63" aria-hidden="true" focusable="false">
      <path d={MARK_PATH} fill={LOGO_ORANGE} />
      <path d={STEP_PATH} fill="currentColor" />
    </svg>
  );
}

/** Full lockup: mark + "propstep" wordmark. */
export function Logo({ className = "brand__logo" }: { className?: string }) {
  return (
    <svg className={className} viewBox="-0.5 -0.5 307 63" aria-hidden="true" focusable="false">
      <path d={MARK_PATH} fill={LOGO_ORANGE} />
      <path d={STEP_PATH} fill="currentColor" />
      <path d={WORDMARK_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export function Brand({ name }: { name: string }) {
  return (
    <Link className="brand" href="/" aria-label={`${name} — home`}>
      <Logo />
    </Link>
  );
}

/* ---------- Masked word-by-word headline ----------
   Splits text children into <span class="split-w"><span class="split-i">word</span></span>
   at render time, so there is no DOM mutation and no hydration mismatch. */
function splitNode(node: ReactNode, counter: { i: number }): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      return String(child)
        .split(/(\s+)/)
        .map((part) => {
          if (!part) return null;
          if (/^\s+$/.test(part)) return part;
          const wi = counter.i++;
          return (
            <span className="split-w" key={`w${wi}`}>
              <span className="split-i" style={{ "--wi": wi } as CSSProperties}>
                {part}
              </span>
            </span>
          );
        });
    }
    if (isValidElement(child)) {
      const el = child as ReactElement<{ children?: ReactNode }>;
      return cloneElement(el, undefined, splitNode(el.props.children, counter));
    }
    return child;
  });
}

export function Split({ children }: { children: ReactNode }) {
  return <>{splitNode(children, { i: 0 })}</>;
}

/* Same masked reveal, but letter by letter (reuses .split-w/.split-i and the --wi stagger, so no new CSS/JS is needed) */
function splitLettersNode(node: ReactNode, counter: { i: number }): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      // Each word's letters are kept together, so a wrapping headline only breaks at spaces
      return String(child)
        .split(/(\s+)/)
        .map((word, w) => {
          if (!word.trim()) return word;
          return (
            <span style={{ whiteSpace: "nowrap" }} key={`w${w}`}>
              {word.split("").map((ch, idx) => (
                <span className="split-w" key={`l${idx}`}>
                  <span className="split-i" style={{ "--wi": counter.i++ } as CSSProperties}>
                    {ch}
                  </span>
                </span>
              ))}
            </span>
          );
        });
    }
    if (isValidElement(child)) {
      const el = child as ReactElement<{ children?: ReactNode }>;
      return cloneElement(el, undefined, splitLettersNode(el.props.children, counter));
    }
    return child;
  });
}

export function SplitLetters({ children }: { children: ReactNode }) {
  return <>{splitLettersNode(children, { i: 0 })}</>;
}

/* ---------- Photo (next/image + Unsplash loader) ---------- */
type PhotoProps = {
  id: string;
  alt?: string;
  ratio?: Ratio;
  sizes?: string;
  eager?: boolean;
  fade?: boolean;
  className?: string;
};

export function Photo({ id, alt = "", ratio = [3, 2], sizes = "100vw", eager = false, fade = true, className }: PhotoProps) {
  const extra = fade && !eager ? { "data-fade": "" } : {};
  return (
    <Image
      src={photoSrc(id, ratio)}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      className={className}
      {...extra}
    />
  );
}

/* ---------- Section heading ---------- */
type SectionHeadProps = {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  /** Rest of the lead: the lead folds to two lines behind a "Read more" link only when it would run longer */
  leadMore?: string;
  link?: ReactNode;
  id?: string;
  split?: boolean;
};

export function SectionHead({ eyebrow, title, lead, leadMore, link, id, split = true }: SectionHeadProps) {
  return (
    <div className={`section-head${link ? " section-head--split" : ""}`}>
      <div>
        <p className="eyebrow" data-reveal="">
          {eyebrow}
        </p>
        <h2 className="h2" id={id} style={{ marginTop: 18 }} {...(split ? { "data-split": "" } : {})}>
          {split ? <Split>{title}</Split> : title}
        </h2>
        {lead ? (
          <ClampText className="lead">
            {lead}
            {leadMore}
          </ClampText>
        ) : null}
      </div>
      {link ? (
        <div data-reveal="" style={{ "--delay": "200ms" } as CSSProperties}>
          {link}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Breadcrumbs ---------- */
export function Crumbs({ items }: { items: [string, string][] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="crumbs" role="list">
        {items.map(([name, href], i) =>
          i === items.length - 1 ? (
            <li key={href}>
              <span aria-current="page">{name}</span>
            </li>
          ) : (
            <li key={href}>
              <Link href={href}>{name}</Link>
            </li>
          ),
        )}
      </ol>
    </nav>
  );
}

/* ---------- Structured data ---------- */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
