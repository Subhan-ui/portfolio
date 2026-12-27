import { contact, profile } from "@/lib/content";
import styles from "./Contact.module.css";
import CopyEmail from "./CopyEmail";

const mail = `mailto:${profile.email}?subject=${encodeURIComponent(profile.firstWords.emailSubject)}`;
const whatsapp = `https://wa.me/${profile.whatsapp}?text=${encodeURIComponent(profile.firstWords.whatsapp)}`;

export default function Contact() {
  return (
    <section className={`band ${styles.contact}`} id="contact">
      <div>
        <h2>{contact.title}</h2>
        <p>{contact.text}</p>
        <a className={styles.mail} href={mail}>
          {profile.email}
        </a>
        <div className="btns">
          <CopyEmail />
          <a className={`btn ${styles.whatsapp}`} href={whatsapp} target="_blank" rel="noopener" aria-label="Message me on WhatsApp">
            <svg aria-hidden="true">
              <use href="/skills.svg#whatsapp" />
            </svg>
            WhatsApp
          </a>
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
      {/* Already sized for phones and computers, so the image service has nothing to add. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.door}
        src="/door.webp"
        alt="A customer at their door cheers beside an orange parcel"
        width={1100}
        height={909}
        loading="lazy"
      />
    </section>
  );
}
