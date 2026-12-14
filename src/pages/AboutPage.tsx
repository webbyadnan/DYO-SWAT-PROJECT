import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ArrowLink, ExternalLink } from "../components/organization/OrganizationParts";
import { ABOUT_SCOPE } from "../data/organizationContent";
import "./AboutPage.css";

export default function AboutPage() {
  return (
    <>
      <section className="inner-hero" id="dyo-overview">
        <p className="eyebrow">District Youth Office</p>
        <h1>About DYO Swat</h1>
        <p className="inner-hero__lead">
          The official youth organisation page of District Youth Affairs Swat, part of the Department of Sports &amp;
          Youth Affairs Khyber Pakhtunkhwa.
        </p>
      </section>

      <section className="content-shell detail-layout">
        <div className="detail-content">
          <section>
            <p className="eyebrow">Vision</p>
            <h2>Young people equipped to shape a confident, skilled and participating Swat.</h2>
            <p>
              DYO Swat works toward a district where youth can discover opportunity, build practical capability, express
              talent and contribute constructively to community life.
            </p>
          </section>

          <section>
            <p className="eyebrow">Mission</p>
            <h2>Connect youth with knowledge, skills, services and civic opportunity.</h2>
            <p>
              The office brings together public programs, reliable guidance, inclusive activities, facilities and
              partnerships for young people aged 15–29.
            </p>
          </section>

          <section>
            <h2>Official service scope</h2>
            <ul>
              {ABOUT_SCOPE.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <ExternalLink className="text-link text-link--with-icon" href="https://kpyouthaffairs.gov.pk/facilities/jawan-marakiz/13">
              View official Jawan Markaz Swat record
              <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
            </ExternalLink>
          </section>

          <section>
            <p className="eyebrow">DYO contribution</p>
            <h2>Public coordination that turns information into access.</h2>
            <p>
              DYO contributes through district outreach, government program coordination, youth-friendly facilities,
              verified information, referrals, training, public events and documentation of outcomes.
            </p>
            <Link className="text-link text-link--with-icon" to="/contributions">
              See contribution and participation routes
              <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
            </Link>
          </section>

          <section>
            <h2>Transparency</h2>
            <p>
              Leadership, contact details, notices, projects and public records are designed to be maintained by
              authorised administrators so information stays current.
            </p>
          </section>
        </div>

        <aside className="detail-sidebar">
          <div className="detail-sidebar__section">
            <span>Office</span>
            <strong>District Youth Office Swat</strong>
          </div>
          <div className="detail-sidebar__section">
            <span>Current officer</span>
            <strong>
              <Link to="/officials#current-officer">Haider Ali</Link>
            </strong>
          </div>
          <div className="detail-sidebar__section">
            <span>Email</span>
            <strong>
              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=youthofficeswat%40gmail.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                youthofficeswat@gmail.com
              </a>
            </strong>
          </div>
          <div className="detail-sidebar__section">
            <span>Primary audience</span>
            <strong>Youth aged 15–29</strong>
          </div>
          <div className="detail-sidebar__section">
            <ArrowLink className="button button--dark" to="/officials">
              Leadership &amp; officers
            </ArrowLink>
          </div>
          <div className="detail-sidebar__section">
            <ArrowLink className="button" to="/projects">
              DYO projects
            </ArrowLink>
          </div>
          <div className="detail-sidebar__section">
            <ArrowLink className="button" to="/contact">
              Contact the office
            </ArrowLink>
          </div>
        </aside>
      </section>
    </>
  );
}
