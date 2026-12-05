import ButtonLink from '../components/ui/ButtonLink'
import YouthDirectory from '../components/youth/YouthDirectory'

export default function TalentedYouthPage() {
  return (
    <>
      <header className="content-shell youth-page-intro">
        <div className="youth-page-intro__inner">
          <div>
            <p className="eyebrow">Youth of Swat</p>
            <h1>Talented youth</h1>
            <p className="youth-page-intro__lead">Discover approved creative, athletic, entrepreneurial and community talent from across Swat.</p>
          </div>
          <ButtonLink to="/register" variant="dark">Register your talent</ButtonLink>
        </div>
      </header>
      <YouthDirectory />
    </>
  );
}
