type Section = { title: string; body: string };

export function InfoPage({ eyebrow, title, intro, sections }: { eyebrow: string; title: React.ReactNode; intro: string; sections: Section[] }) {
  return (
    <div className="catalogue-page">
      <header className="catalogue-hero">
        <div className="catalogue-title">
          <span className="section-number">Meridian / {eyebrow}</span>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
      </header>
      <div className="catalogue-body info-sections">
        {sections.map((section) => <section key={section.title}><h2>{section.title}</h2><p>{section.body}</p></section>)}
      </div>
    </div>
  );
}
