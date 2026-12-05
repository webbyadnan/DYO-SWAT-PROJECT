
import ButtonLink from '../components/ui/ButtonLink'
import YouthDirectory from '../components/youth/YouthDirectory'

export default function EmergingYouthPage() {
  return (
    <>
      <header className="content-shell youth-page-intro">
        <div className="youth-page-intro__inner">
          <div>
            <p className="eyebrow">Youth of Swat</p>
            <h1>Emerging youth</h1>
            <p className="youth-page-intro__lead">Young people building skills, leadership experience and meaningful community work across Swat.</p>
          </div>
          <ButtonLink to="/register" variant="dark">Submit your profile</ButtonLink>
        </div>
      </header>
      <YouthDirectory />
    </>
  );
}
