import { SITE_COPY } from "@/lib/site-copy";
import { AboutHistory } from "@/components/about-history";
import styles from "./about-history.module.css";

export function AboutPageContent() {
  return (
    <main className={`page ${styles.page}`}>
      <section className={`about-card layout-frame ${styles.card}`}>
        <h1 className="page-title page-stagger page-stagger-0">{SITE_COPY.about.title}</h1>
        <p className="page-subtitle page-stagger page-stagger-1">{SITE_COPY.about.subtitle}</p>
        <AboutHistory />
      </section>
    </main>
  );
}
