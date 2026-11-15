
import { YouthHero, SectionHeader, PrototypeNote, ProfileGrid, CtaPanel } from "../components/youth/YouthPageParts";
import { EMERGING_PROFILES, DEMO_NOTES } from "../data/youthContent";

export default function EmergingYouthPage() {
  return (
    <>
      <YouthHero
        eyebrow="Youth of Swat"
        title="Emerging youth"
        lead="A place for young people who are building skills, taking early leadership roles and beginning meaningful work in their communities."
        asideTitle="Private by default"
        asideText="Submitting a profile does not make it public. DYO reviews every entry and publishes selected details only with consent."
      />
      <section className="content-shell">
        <SectionHeader
          eyebrow="Emerging pathways"
          title="Show progress, not just prizes."
          action={{ to: "/youth-register", label: "Submit your profile" }}
        />
        <PrototypeNote {...DEMO_NOTES.emerging} />
        <ProfileGrid profiles={EMERGING_PROFILES} />
      </section>
      <CtaPanel
        eyebrow="Your next step"
        title="Let DYO know what you are building."
        text="Register privately for review, recognition and future youth opportunities."
        to="/register"
        label="Open youth register"
      />
    </>
  );
}
