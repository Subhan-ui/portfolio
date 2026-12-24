import { contact, profile } from "@/lib/content";
import styles from "./Contact.module.css";
import CopyEmail from "./CopyEmail";

export default function Contact() {
  return (
    <section className={`band field ${styles.contact}`} id="contact">
      <div>
        <h2>{contact.title}</h2>
        <p>{contact.text}</p>
      </div>
      <div>
        <a className={styles.mail} href={`mailto:${profile.email}`}>
          {profile.email}
        </a>
        <div className="btns">
          <CopyEmail />
          <a className="btn" href={profile.cv} download>
            Download CV
          </a>
        </div>
        <div className={styles.links}>
          <a href={profile.linkedin}>LinkedIn</a>
          <a href={profile.github}>GitHub</a>
          <a href={profile.phoneHref}>{profile.phone}</a>
        </div>
      </div>
    </section>
  );
}
