import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Clock3, Edit3, ImagePlus, Plus, RefreshCw, Store, Trash2, X } from 'lucide-react';
import { api, imageUrl, money } from '../api';
import { EmptyState, Loader, Modal, Notice, StatusPill } from '../components/UI';

const facilityOptions = ['Electricity', 'Water', 'Parking', 'Washroom'];

function ListingForm({ initial, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [facilities, setFacilities] = useState(initial?.facilities || ['Electricity', 'Water']);
  const [previews, setPreviews] = useState(initial?.images || []);

  function toggle(value) { setFacilities((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]); }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    form.set('facilities', JSON.stringify(facilities));
    form.set('keepImages', JSON.stringify(initial?.images || []));
    try {
      await api(initial ? `/spaces/${initial.id}` : '/spaces', { method: initial ? 'PATCH' : 'POST', body: form });
      onSaved(); onClose();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <form className="stack-form listing-form" onSubmit={submit}>
    {error && <Notice>{error}</Notice>}
    <div className="form-grid-two"><label className="field"><span>Space name</span><input name="name" defaultValue={initial?.name || ''} placeholder="e.g. Uttara Corner Shop" required minLength="3" /></label><label className="field"><span>Business suitability</span><select name="businessType" defaultValue={initial?.businessType || 'Food Stall'}>{['Food Stall', 'Retail Shop', 'Kiosk', 'Office', 'Salon', 'Other'].map((type) => <option key={type}>{type}</option>)}</select></label></div>
    <div className="form-grid-two"><label className="field"><span>Location / area</span><select name="location" defaultValue={initial?.location || 'Uttara'}>{['Uttara', 'Mirpur', 'Dhanmondi', 'Banani', 'Mohammadpur', 'Gulshan', 'Bashundhara', 'Other'].map((area) => <option key={area}>{area}</option>)}</select></label><label className="field"><span>Full address</span><input name="address" defaultValue={initial?.address || ''} placeholder="Road, sector, area, Dhaka" required minLength="4" /></label></div>
    <div className="form-grid-two"><label className="field"><span>Monthly rent (BDT)</span><input name="rent" type="number" min="1" defaultValue={initial?.rent || ''} placeholder="12000" required /></label><label className="field"><span>Space size (sq ft)</span><input name="size" type="number" min="1" defaultValue={initial?.size || ''} placeholder="120" required /></label></div>
    <div className="form-grid-two"><label className="field"><span>Minimum rental term</span><div className="input-with-suffix"><input name="minDurationMonths" type="number" min="1" defaultValue={initial?.minDurationMonths || 1} required /><span>months</span></div></label><label className="field"><span>Maximum rental term</span><div className="input-with-suffix"><input name="maxDurationMonths" type="number" min="1" defaultValue={initial?.maxDurationMonths || 12} required /><span>months</span></div></label></div>
    <label className="field"><span>Description</span><textarea name="description" rows="4" defaultValue={initial?.description || ''} placeholder="Describe the space, access, frontage and what kind of business it suits…" required minLength="20" /></label>
    <div className="field"><span>Facilities available</span><div className="facility-options form-facilities">{facilityOptions.map((item) => <label key={item} className={`facility-option ${facilities.includes(item) ? 'checked' : ''}`}><input type="checkbox" checked={facilities.includes(item)} onChange={() => toggle(item)} /><span className="facility-check"><Check size={12} /></span>{item}</label>)}</div></div>
    <label className="upload-box"><ImagePlus size={20} /><span><b>Add space photos</b><small>JPG, PNG or WEBP · up to 5 images, 5 MB each</small></span><input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setPreviews((current) => [...current, ...Array.from(e.target.files || []).map((file) => URL.createObjectURL(file))])} /></label>
    {previews.length > 0 && <div className="upload-previews">{previews.map((src, index) => <img key={`${src}-${index}`} src={imageUrl(src) || src} alt={`Space preview ${index + 1}`} />)}</div>}
    <div className="form-note"><Clock3 size={14} /> New listings and edits are reviewed by the SpaceMatch admin before appearing publicly.</div>
    <div className="modal-form-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Submit listing'} <ArrowUpRight size={15} /></button></div>
  </form>;
}

export default function OwnerDashboard() {
  const [spaces, setSpaces] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState('');

  async function load() {
    setLoading(true); setError('');
    try { const [listingData, bookingData] = await Promise.all([api('/spaces/mine'), api('/bookings/incoming')]); setSpaces(listingData); setBookings(bookingData); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  function createListing() { setEditing(null); setEditorOpen(true); }
  function editListing(space) { setEditing(space); setEditorOpen(true); }
  async function toggleAvailability(space) {
    setBusyId(space.id); setError('');
    try { await api(`/spaces/${space.id}/availability`, { method: 'PATCH', body: JSON.stringify({ isAvailable: !space.isAvailable }) }); setNotice('Availability updated.'); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }
  async function deleteListing(space) {
    if (!window.confirm(`Delete “${space.name}”? This cannot be undone.`)) return;
    setBusyId(space.id); setError('');
    try { await api(`/spaces/${space.id}`, { method: 'DELETE' }); setNotice('Listing deleted.'); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }
  async function respond(booking, status) {
    setBusyId(booking.id); setError('');
    try { await api(`/bookings/${booking.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); setNotice(`Request ${status.toLowerCase()}.`); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }

  const pending = bookings.filter((booking) => booking.status === 'PENDING').length;
  return <div className="dashboard-page">
    <div className="page-title-row"><div><span className="eyebrow">YOUR SPACE, YOUR BUSINESS</span><h1>Owner studio<span>.</span></h1><p>Manage your listings, respond to interest and keep your availability up to date.</p></div><button className="button button-dark" onClick={createListing}><Plus size={16} /> Add a space</button></div>
    <div className="summary-strip"><div><small>YOUR LISTINGS</small><b>{spaces.length}</b></div><div><small>NEEDS REVIEW</small><b>{spaces.filter((space) => space.status === 'PENDING').length}</b></div><div><small>NEW REQUESTS</small><b>{pending}</b></div></div>
    {error && <Notice onClose={() => setError('')}>{error}</Notice>}{notice && <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice>}
    <section className="dashboard-section"><div className="list-section-heading"><div><h2>Your spaces</h2><p>Keep your information clear and current.</p></div><button className="icon-text-button" onClick={load}><RefreshCw size={14} /> Refresh</button></div>
      {loading ? <Loader label="Loading your listings" /> : spaces.length ? <div className="owner-listings">{spaces.map((space) => <article className="owner-listing" key={space.id}><img src={imageUrl(space.images?.[0]) || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=600&q=80'} alt={space.name} onError={(e) => { e.currentTarget.style.display = 'none'; }} /><div className="owner-listing-info"><div className="owner-listing-title"><h3>{space.name}</h3><StatusPill status={space.status} /></div><p>{space.location} · {space.size} sq ft · {money(space.rent)} / month</p><small>{space.facilities.join(' · ') || 'No facilities listed'}</small><div className="owner-listing-actions"><button className="text-action" onClick={() => editListing(space)}><Edit3 size={13} /> Edit details</button><button className="text-action" onClick={() => toggleAvailability(space)} disabled={busyId === space.id}>{space.isAvailable ? 'Mark unavailable' : 'Mark available'}</button><button className="text-action danger-action" onClick={() => deleteListing(space)} disabled={busyId === space.id}><Trash2 size={13} /> Delete</button></div></div><span className={`availability-dot ${space.isAvailable ? 'is-available' : ''}`} title={space.isAvailable ? 'Available' : 'Unavailable'} /></article>)}</div> : <EmptyState icon={Store} title="Your first space starts here" description="Add the details and photos of a space you would like to make available." action={<button className="button button-dark" onClick={createListing}><Plus size={15} /> Add your first listing</button>} />}
    </section>
    <section className="dashboard-section"><div className="list-section-heading"><div><h2>Booking requests</h2><p>People who have expressed interest in your spaces.</p></div><span className="subtle-count">{bookings.length} total</span></div>
      {loading ? <Loader label="Loading requests" /> : bookings.length ? <div className="incoming-list">{bookings.map((booking) => <article className="incoming-card" key={booking.id}><div className="incoming-avatar">{booking.renter.name.slice(0, 1).toUpperCase()}</div><div className="incoming-copy"><div className="incoming-title"><b>{booking.renter.name}</b><StatusPill status={booking.status} /></div><p>Interested in <strong>{booking.space.name}</strong></p><small>{booking.renter.email}{booking.renter.phone ? ` · ${booking.renter.phone}` : ''}</small>{booking.message && <blockquote>“{booking.message}”</blockquote>}</div><div className="incoming-actions">{booking.status === 'PENDING' ? <><button className="button button-dark button-small" disabled={busyId === booking.id} onClick={() => respond(booking, 'ACCEPTED')}><Check size={14} /> Accept</button><button className="button button-outline button-small" disabled={busyId === booking.id} onClick={() => respond(booking, 'REJECTED')}><X size={14} /> Decline</button></> : <span className="subtle-count">{new Date(booking.createdAt).toLocaleDateString()}</span>}</div></article>)}</div> : <EmptyState icon={Clock3} title="No booking requests yet" description="When a renter requests one of your approved spaces, the request will appear here." />}
    </section>
    <Modal open={editorOpen} onClose={() => setEditorOpen(false)} title={editing ? 'Update your listing' : 'Add a new space'} eyebrow="SPACE OWNER WORKSPACE" wide><ListingForm key={editing?.id || 'new-listing'} initial={editing} onClose={() => setEditorOpen(false)} onSaved={async () => { setNotice(editing ? 'Your changes were submitted for review.' : 'Your listing was submitted for review.'); await load(); }} /></Modal>
  </div>;
}
