import { YouthHero, SectionHeader, ProfileGrid, CtaPanel } from "../components/youth/YouthPageParts";
import { ACTIVE_PATHS } from "../data/youthContent";

export default function ActiveYouthPage() {
  return (
    <>
      <YouthHero
        eyebrow="Youth of Swat"
        title="Active youth"
        lead="A simple view of youth participation across Swat—from emerging potential and recognised talent to practical training."
        asideTitle="Ages 15–29"
        asideText="Profiles remain private until DYO review and consent. Training availability is published through the current opportunity record."
      />
      <section className="content-shell" aria-labelledby="active-paths-title">
        <SectionHeader eyebrow="Explore active youth" title="Choose the area you need." titleId="active-paths-title" />
        <ProfileGrid profiles={ACTIVE_PATHS} />
      </section>
      <CtaPanel
        eyebrow="Take part"
        title="Register your talent or join an approved youth activity."
        text="Submission is private until reviewed by DYO Swat."
        to="/register"
        label="Open youth register"
      />
    </>
  );
}
