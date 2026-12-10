import { ArrowUpRight, Check, MapPin, Ruler, Zap } from 'lucide-react';
import { imageUrl, money } from '../api';

const fallback = 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85';

export default function SpaceCard({ space, onOpen, compare = false, selected = false, onCompare }) {
  const score = space.recommendation?.matchScore;
  return (
    <article className="space-card">
      <button className="space-image-button" onClick={() => onOpen(space)} aria-label={`View ${space.name}`}>
        <img className="space-image" src={imageUrl(space.images?.[0]) || fallback} alt={space.name} loading="lazy" onError={(event) => { event.currentTarget.src = fallback; }} />
        <span className="image-category">{space.businessType}</span>
        {Number.isFinite(score) && <span className="match-chip"><span className="match-spark">✳</span>{score}% match</span>}
        <span className="image-arrow"><ArrowUpRight size={17} /></span>
      </button>
      <div className="space-card-body">
        <div className="space-card-heading"><div><h3>{space.name}</h3><p className="space-location"><MapPin size={13} /> {space.location}</p></div></div>
        <div className="space-facts"><span><Ruler size={14} /> {space.size} sq ft</span><span><Zap size={14} /> {space.facilities?.length || 0} facilities</span></div>
        <div className="space-card-footer"><div className="rent-price">{money(space.rent)}<small> / month</small></div><button className="text-action" onClick={() => onOpen(space)}>View details <ArrowUpRight size={14} /></button></div>
        {compare && <button className={`compare-check ${selected ? 'selected' : ''}`} onClick={() => onCompare(space)}><span>{selected && <Check size={12} />}</span>{selected ? 'Added to compare' : 'Add to compare'}</button>}
      </div>
    </article>
  );
}
