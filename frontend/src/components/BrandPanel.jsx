import {
  BookOpen,
  Cpu,
  GraduationCap,
  PenTool,
  ShieldCheck,
  Shirt,
  Sparkles,
  Watch,
} from 'lucide-react';

const CATEGORIES = [
  { label: 'Books', icon: BookOpen },
  { label: 'Electronics', icon: Cpu },
  { label: 'Stationery', icon: PenTool },
  { label: 'Clothing', icon: Shirt },
  { label: 'Accessories', icon: Watch },
];

export default function BrandPanel() {
  return (
    <section className="brand-panel" aria-label="Campus Marketplace Overview">
      <div className="brand-logo-row">
        <div className="brand-logo-badge">
          <GraduationCap size={26} strokeWidth={2.2} />
        </div>
        <div className="brand-logo-text">
          <span className="brand-name">Campus Marketplace</span>
          <span className="brand-tagline">Verified Student Exchange</span>
        </div>
      </div>

      <div>
        <h2 className="brand-headline">
          Buy, Sell &amp; Exchange <span>Within Your Campus</span>
        </h2>
        <p className="brand-description" style={{ marginTop: '14px' }}>
          A trusted college-only marketplace connecting students to trade new and second-hand
          textbooks, calculators, stationery, apparel, and everyday campus essentials safely.
        </p>
      </div>

      <div className="category-pills" aria-label="Marketplace Categories">
        {CATEGORIES.map(({ label, icon: Icon }) => (
          <span key={label} className="category-pill">
            <Icon size={15} />
            {label}
          </span>
        ))}
      </div>

      <div className="brand-highlights">
        <div className="highlight-card">
          <div className="highlight-card-head">
            <ShieldCheck size={17} />
            <span>Role-Verified Access</span>
          </div>
          <p>Dedicated portals with backend-verified Admin, Buyer, and Seller permissions.</p>
        </div>

        <div className="highlight-card">
          <div className="highlight-card-head">
            <Sparkles size={17} />
            <span>Zero Middlemen</span>
          </div>
          <p>Browse listings, save wishlists, and send purchase requests directly on campus.</p>
        </div>
      </div>
    </section>
  );
}
