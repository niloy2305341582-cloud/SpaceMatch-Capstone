import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Compass, Filter, HeartHandshake, MapPin, Search, Sparkles, SlidersHorizontal, X } from 'lucide-react';
import { api, imageUrl, money } from '../api';
import { useAuth } from '../auth';
import SpaceCard from '../components/SpaceCard';
import { EmptyState, Loader, Modal, Notice } from '../components/UI';

const facilitiesList = ['Electricity', 'Water', 'Parking', 'Washroom'];
const initialFilters = { query: '', location: '', businessType: '', maxBudget: '15000', requiredSize: '', durationMonths: '', facilities: ['Electricity'] };
const fallbackHero = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1600&q=90';

export default function Explore() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sort, setSort] = useState('match');
  const [recommended, setRecommended] = useState(false);
  const [activeSpace, setActiveSpace] = useState(null);
  const [selected, setSelected] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Incorrect or misleading information');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => { loadSpaces(); }, []);

  async function loadSpaces() {
    setLoading(true); setError('');
    try { setSpaces(await api('/spaces')); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  function updateFilter(key, value) { setFilters((current) => ({ ...current, [key]: value })); }
  function toggleFacility(value) {
    setFilters((current) => ({ ...current, facilities: current.facilities.includes(value) ? current.facilities.filter((item) => item !== value) : [...current.facilities, value] }));
  }

  async function searchSpaces(event) {
    event?.preventDefault(); setWorking(true); setError(''); setRecommended(false);
    const params = new URLSearchParams();
    if (filters.query.trim()) params.set('q', filters.query.trim());
    if (filters.location) params.set('location', filters.location);
    if (filters.businessType) params.set('businessType', filters.businessType);
    if (filters.maxBudget) params.set('maxRent', filters.maxBudget);
    if (filters.requiredSize) params.set('minSize', filters.requiredSize);
    if (filters.facilities.length) params.set('facilities', filters.facilities.join(','));
    try { setSpaces(await api(`/spaces?${params.toString()}`)); }
    catch (err) { setError(err.message); }
    finally { setWorking(false); }
  }

  async function getRecommendations(event) {
    event?.preventDefault(); setWorking(true); setError(''); setRecommended(true);
    try {
      const result = await api('/spaces/recommend', { method: 'POST', body: JSON.stringify({
        location: filters.location,
        maxBudget: filters.maxBudget ? Number(filters.maxBudget) : null,
        requiredSize: filters.requiredSize ? Number(filters.requiredSize) : null,
        businessType: filters.businessType,
        facilities: filters.facilities,
        durationMonths: filters.durationMonths ? Number(filters.durationMonths) : null,
        query: filters.query,
      }) });
      setSpaces(result.spaces || []);
      setSort('match');
      setNotice('Recommendations ranked against your requirements.');
      window.setTimeout(() => setNotice(''), 3500);
    } catch (err) { setError(err.message); setRecommended(false); }
    finally { setWorking(false); }
  }

  const visibleSpaces = useMemo(() => [...spaces].sort((a, b) => {
    if (sort === 'rent') return a.rent - b.rent;
    if (sort === 'size') return a.size - b.size;
    return (b.recommendation?.matchScore || 0) - (a.recommendation?.matchScore || 0);
  }), [spaces, sort]);

  function toggleCompare(space) {
    setSelected((current) => current.some((item) => item.id === space.id) ? current.filter((item) => item.id !== space.id) : current.length >= 3 ? current : [...current, space]);
  }

  async function requestSpace() {
    if (!user) { navigate('/login'); return; }
    if (user.role !== 'RENTER') { setNotice('Booking requests are available from a renter account.'); return; }
    setWorking(true); setError('');
    try {
      await api('/bookings', { method: 'POST', body: JSON.stringify({ spaceId: activeSpace.id, message: 'I am interested in this space. Please contact me with the next steps.' }) });
      setActiveSpace(null); setNotice('Your request has been sent to the space owner.');
      window.setTimeout(() => setNotice(''), 4000);
    } catch (err) { setError(err.message); }
    finally { setWorking(false); }
  }

  async function submitReport(event) {
    event.preventDefault();
    if (!user) { navigate('/login'); return; }
    try {
      await api('/reports', { method: 'POST', body: JSON.stringify({ spaceId: activeSpace.id, reason: reportReason, details: reportDetails }) });
      setReportOpen(false); setReportDetails(''); setNotice('Thank you. Your report has been sent to the administration team.');
      window.setTimeout(() => setNotice(''), 4000);
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="explore-page">
      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> THE SPACE MARKETPLACE</div>
          <h1>Find a place for<br /><em>what comes next.</em></h1>
          <p className="hero-description">Good ideas need the right setting. Discover small commercial spaces that fit your plans, your budget and the way you want to work.</p>
          <div className="hero-actions"><a href="#space-search" className="button button-dark">Explore available spaces <ArrowUpRight size={16} /></a><span className="hero-proof"><HeartHandshake size={16} /> Made for small businesses</span></div>
          <div className="hero-mini-stats"><div><b>01</b><span>Tell us what you need</span></div><div><b>02</b><span>Compare suitable spaces</span></div><div><b>03</b><span>Request a viewing</span></div></div>
        </div>
        <div className="hero-visual">
          <img src={fallbackHero} alt="Warm, welcoming small commercial café interior" />
          <div className="hero-image-label"><span className="hero-label-mark"><MapPin size={15} /></span><span><b>A space with potential</b><small>For your next big idea</small></span></div>
          <div className="hero-vertical-note">LOCAL SPACES · BETTER DISCOVERY</div>
          <span className="hero-image-index">01 / 03</span>
        </div>
        <div className="hero-decoration" aria-hidden="true">S.</div>
      </section>

      <section className="trust-strip"><span>BUILT AROUND THE DETAILS THAT MATTER</span><div><span><Check size={14} /> Clear listing details</span><span><Check size={14} /> Relevant recommendations</span><span><Check size={14} /> Direct booking requests</span></div></section>

      <section className="search-section" id="space-search">
        <div className="section-heading"><div><span className="eyebrow">START WITH YOUR REQUIREMENTS</span><h2>What does your business need?</h2><p>A few details help us narrow down the right kind of place.</p></div><span className="section-number">01 <span>—</span> DISCOVER</span></div>
        <form className="search-panel" onSubmit={searchSpaces}>
          <div className="search-topline"><div className="search-panel-title"><span className="search-icon"><SlidersHorizontal size={17} /></span><div><b>Space preferences</b><small>Set your priorities below</small></div></div><button type="button" className="reset-link" onClick={() => { setFilters(initialFilters); setRecommended(false); }}>Reset filters <X size={13} /></button></div>
          <div className="filter-grid">
            <label className="field"><span>Search keywords</span><div className="input-with-icon"><Search size={16} /><input value={filters.query} onChange={(e) => updateFilter('query', e.target.value)} placeholder="e.g. takeaway, boutique, studio" /></div></label>
            <label className="field"><span>Preferred area</span><select value={filters.location} onChange={(e) => updateFilter('location', e.target.value)}><option value="">Any location</option>{['Uttara', 'Mirpur', 'Dhanmondi', 'Banani', 'Mohammadpur'].map((area) => <option key={area}>{area}</option>)}</select></label>
            <label className="field"><span>Business type</span><select value={filters.businessType} onChange={(e) => updateFilter('businessType', e.target.value)}><option value="">Any business</option>{['Food Stall', 'Retail Shop', 'Kiosk', 'Office', 'Salon'].map((type) => <option key={type}>{type}</option>)}</select></label>
            <label className="field"><span>Maximum monthly rent</span><div className="input-with-icon money-input"><span>৳</span><input type="number" min="0" value={filters.maxBudget} onChange={(e) => updateFilter('maxBudget', e.target.value)} placeholder="15,000" /></div></label>
            <label className="field"><span>Minimum space size</span><div className="input-with-suffix"><input type="number" min="0" value={filters.requiredSize} onChange={(e) => updateFilter('requiredSize', e.target.value)} placeholder="Any size" /><span>sq ft</span></div></label>
            <label className="field"><span>Rental duration</span><div className="input-with-suffix"><input type="number" min="1" max="120" value={filters.durationMonths} onChange={(e) => updateFilter('durationMonths', e.target.value)} placeholder="Flexible" /><span>months</span></div></label>
          </div>
          <div className="facilities-row"><div><b>Must-have facilities</b><small>Select what your space should include</small></div><div className="facility-options">{facilitiesList.map((item) => <label key={item} className={`facility-option ${filters.facilities.includes(item) ? 'checked' : ''}`}><input type="checkbox" checked={filters.facilities.includes(item)} onChange={() => toggleFacility(item)} /><span className="facility-check"><Check size={12} /></span>{item}</label>)}</div></div>
          <div className="search-actions"><span className="search-hint"><Sparkles size={15} /> Your preferences shape the recommendations.</span><div><button className="button button-outline" type="submit" disabled={working}><Search size={15} /> Search spaces</button><button className="button button-accent" type="button" onClick={getRecommendations} disabled={working}><Sparkles size={15} /> Find my best match</button></div></div>
        </form>
      </section>

      <section className="results-section">
        <div className="results-heading"><div><span className="eyebrow">A SHORTLIST WORTH EXPLORING</span><h2>{recommended ? 'Your recommended spaces' : 'Spaces with possibility'}</h2><p>{recommended ? 'Ranked by how closely each available listing fits your requirements.' : 'Explore available commercial spaces, then compare the details that matter.'}</p></div><label className="sort-control"><span>Sort by</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="match">Best match</option><option value="rent">Lowest rent</option><option value="size">Space size</option></select><ChevronDown size={14} /></label></div>
        {notice && <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice>}
        {error && <Notice onClose={() => setError('')}>{error}</Notice>}
        {loading || working ? <Loader label={working ? 'Finding the right spaces' : 'Loading available spaces'} /> : visibleSpaces.length ? <div className="space-grid">{visibleSpaces.map((space) => <SpaceCard key={space.id} space={space} onOpen={setActiveSpace} compare selected={selected.some((item) => item.id === space.id)} onCompare={toggleCompare} />)}</div> : <EmptyState icon={Compass} title="No spaces found just yet" description="Try widening your budget, changing the location or removing one of your must-have facilities." action={<button className="button button-outline" onClick={() => { setFilters({ ...initialFilters, facilities: [] }); loadSpaces(); }}>Clear filters</button>} />}
        <div className="results-footnote"><span>SPACE INFORMATION</span><p>Listings are provided by space owners. Always confirm details and arrange a viewing before making a rental decision.</p></div>
      </section>

      <section className="owner-callout"><div className="callout-art"><div className="callout-circle" /><div className="callout-building"><span /><span /><span /><i /></div></div><div className="callout-copy"><span className="eyebrow">HAVE A SPACE TO SHARE?</span><h2>Put an unused space<br /><em>to good use.</em></h2><p>Reach people looking for exactly the kind of place you have. Create a listing and let the right opportunity find its way to you.</p><button className="button button-light" onClick={() => user?.role === 'OWNER' ? navigate('/owner') : navigate('/register')}>List your space <ArrowUpRight size={16} /></button></div></section>

      {selected.length > 0 && <div className="compare-dock"><div><b>{selected.length} of 3 spaces selected</b><small>Compare the details side by side</small></div><div className="compare-dock-actions"><button className="text-action" onClick={() => setSelected([])}>Clear</button><button className="button button-dark button-small" disabled={selected.length < 2} onClick={() => setCompareOpen(true)}>Compare spaces <ArrowRight size={14} /></button></div></div>}

      <Modal open={Boolean(activeSpace)} onClose={() => setActiveSpace(null)} wide>
        {activeSpace && <div className="detail-layout"><div className="detail-image-wrap"><img src={imageUrl(activeSpace.images?.[0]) || fallbackHero} alt={activeSpace.name} onError={(event) => { event.currentTarget.src = fallbackHero; }} /><span className="image-category">{activeSpace.businessType}</span></div><div className="detail-copy"><span className="eyebrow">SPACE DETAILS</span><h2>{activeSpace.name}</h2><p className="space-location"><MapPin size={14} /> {activeSpace.address || activeSpace.location}</p><div className="detail-price">{money(activeSpace.rent)} <small>/ month</small></div><div className="detail-stat-grid"><div><small>Space size</small><b>{activeSpace.size} sq ft</b></div><div><small>Rental term</small><b>{activeSpace.minDurationMonths}–{activeSpace.maxDurationMonths} months</b></div></div><p className="detail-description">{activeSpace.description}</p><div className="detail-facilities"><b>Facilities included</b><div>{activeSpace.facilities?.map((facility) => <span key={facility}><Check size={13} /> {facility}</span>)}</div></div>{activeSpace.recommendation && <div className="detail-match"><div><Sparkles size={15} /><b>{activeSpace.recommendation.matchScore}% compatibility</b></div><small>{activeSpace.recommendation.explanation}</small>{activeSpace.recommendation.breakdown && <div className="match-breakdown">{[['Location', 'location'], ['Budget', 'budget'], ['Business fit', 'business'], ['Space size', 'size'], ['Facilities', 'facilities'], ['Rental term', 'duration']].map(([label, key]) => <span key={key}><i>{label}</i><b>{Math.round((activeSpace.recommendation.breakdown[key] || 0) * 100)}%</b></span>)}</div>}</div>}<button className="button button-dark button-full" onClick={requestSpace} disabled={working}>{working ? 'Sending request…' : 'Request this space'} <ArrowUpRight size={16} /></button><button className="report-link" onClick={() => setReportOpen(true)}>Report this listing</button></div></div>}
      </Modal>

      <Modal open={compareOpen} onClose={() => setCompareOpen(false)} title="A closer look" eyebrow="COMPARE SPACES" wide>
        <p className="modal-intro">Compare the essentials before deciding which space to explore further.</p>
        <div className="comparison-table"><div className="comparison-labels"><b>Monthly rent</b><b>Location</b><b>Size</b><b>Business type</b><b>Facilities</b><b>Rental term</b></div>{selected.map((space) => <div className="comparison-column" key={space.id}><b className="comparison-name">{space.name}</b><strong>{money(space.rent)}</strong><span>{space.location}</span><span>{space.size} sq ft</span><span>{space.businessType}</span><span>{space.facilities.join(', ') || 'Not specified'}</span><span>{space.minDurationMonths}–{space.maxDurationMonths} months</span><button className="text-action" onClick={() => { setCompareOpen(false); setActiveSpace(space); }}>View details <ArrowUpRight size={13} /></button></div>)}</div>
      </Modal>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report this listing" eyebrow="HELP KEEP SPACEMATCH TRUSTWORTHY">
        <form className="stack-form" onSubmit={submitReport}><label className="field"><span>What is the issue?</span><select value={reportReason} onChange={(e) => setReportReason(e.target.value)}><option>Incorrect or misleading information</option><option>Unavailable space</option><option>Inappropriate content</option><option>Possible scam or suspicious listing</option><option>Other</option></select></label><label className="field"><span>Additional details</span><textarea rows="4" value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} placeholder="Tell us a little more (optional)" /></label><button className="button button-dark button-full" type="submit">Send report <ArrowRight size={15} /></button></form>
      </Modal>
    </div>
  );
}
