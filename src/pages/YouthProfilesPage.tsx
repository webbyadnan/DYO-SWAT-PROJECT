import { YouthHero, ArrowLink } from "../components/youth/YouthPageParts";
import { PUBLICATION_STEPS } from "../data/youthContent";
import YouthDirectory from '../components/youth/YouthDirectory'

export default function YouthProfilesPage() {
  return (
    <>
      <YouthHero
        split={false}
        eyebrow="Emerging & talented youth"
        title="Youth profiles"
        lead="Selected profiles celebrate achievement, creativity, enterprise, service and talent only after review and explicit permission to publish."
        asideTitle="Private by default"
        asideText="Registration does not make a profile public. DYO staff review every entry and publish only approved information with consent."
      />
      <YouthDirectory />

      <section className="content-shell content-shell--soft">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Publication safeguards</p>
            <h2>How a profile becomes public.</h2>
          </div>
          <ArrowLink className="button" to="/leaders">Explore leaders</ArrowLink>
        </div>
        <ol className="process-list">
          {PUBLICATION_STEPS.map((s) => (
            <li key={s.number}>
              <span>{s.number}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
