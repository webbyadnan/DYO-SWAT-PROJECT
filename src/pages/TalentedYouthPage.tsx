import { YouthHero, SectionHeader, PrototypeNote, ProfileGrid, CtaPanel } from "../components/youth/YouthPageParts";
import { TALENTED_PROFILES, DEMO_NOTES } from "../data/youthContent";

export default function TalentedYouthPage() {
  return (
    <>
      <YouthHero
        eyebrow="Youth of Swat"
        title="Talented youth"
        lead="Approved profiles celebrating verified creative, athletic, entrepreneurial and community achievements by young people across Swat."
        asideTitle="Reviewed before publication"
        asideText="DYO verifies submitted information and confirms consent before any name, image or achievement appears publicly."
      />
      <section className="content-shell">
        <SectionHeader
          eyebrow="Talent areas"
          title="Different strengths. One district platform."
          action={{ to: "/youth-register", label: "Register your talent" }}
        />
        <PrototypeNote {...DEMO_NOTES.talented} />
        <ProfileGrid profiles={TALENTED_PROFILES} />
      </section>
      <CtaPanel
        eyebrow="Be considered"
        title="Share your achievement privately with DYO."
        text="Selected profiles may be published only after review, verification and your permission."
        to="/register"
        label="Open talent register"
      />
    </>
  );
}
