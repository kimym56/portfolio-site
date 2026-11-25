import { HeroSplit } from "@/components/hero-split";
import packedCharacter from "@/public/frames/character-tracking-packed/manifest.json";
import { SITE_COPY } from "@/lib/site-copy";

export default function HomePage() {
  return (
    <main className="home-page page">
      <style>{`
        @media (min-width: 48rem) {
          body {
            overflow-y: hidden;
          }
        }
        @media (max-width: 47.999rem) {
          body {
            overflow-y: visible;
          }
        }
      `}</style>
      {packedCharacter.atlases.map(atlas => (
        <link key={atlas.id} rel="preload" as="image" href={atlas.src}
          media="(any-pointer: fine) and (any-hover: hover) and (prefers-reduced-motion: no-preference)" />
      ))}
      <HeroSplit copy={SITE_COPY.home} />
    </main>
  );
}
