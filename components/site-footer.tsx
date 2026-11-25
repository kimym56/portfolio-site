import Link from "next/link";
import styles from "./site-footer.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.inner} layout-frame`}>
        <p>
          {`© ${new Date().getFullYear()} YongMin Kim`}
          <span aria-hidden="true"> · </span>
          <Link className={styles.link} href="/projects?project=website">
            Behind this site
          </Link>
        </p>
      </div>
    </footer>
  );
}
