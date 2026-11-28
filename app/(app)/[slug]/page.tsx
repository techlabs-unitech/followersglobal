const PAGES: Record<string, string> = { profile: "Profile", support: "Contact us", prices: "Fastest services", updates: "Updates", guide: "How to use" };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(PAGES).map((slug) => ({ slug }));

export default async function Placeholder({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <div className="dash">
      <h1 className="pt">{PAGES[slug]}</h1>
      <div className="fcard"><p className="sub" style={{ margin: 0 }}>This screen is next to build.</p></div>
    </div>
  );
}
