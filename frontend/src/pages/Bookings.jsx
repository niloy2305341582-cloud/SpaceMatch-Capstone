import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, ClipboardList, MapPin, MessageCircle, RotateCcw } from 'lucide-react';
import { api, imageUrl, money } from '../api';
import { EmptyState, Loader, Notice, StatusPill } from '../components/UI';

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load() {
    setLoading(true); setError('');
    try { setBookings(await api('/bookings/mine')); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function cancel(id) {
    setBusyId(id); setError('');
    try { await api(`/bookings/${id}/cancel`, { method: 'PATCH' }); setNotice('Your request has been cancelled.'); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }

  const activeCount = bookings.filter((item) => ['PENDING', 'ACCEPTED'].includes(item.status)).length;
  return <div className="dashboard-page">
    <div className="page-title-row"><div><span className="eyebrow">YOUR RENTAL JOURNEY</span><h1>My requests<span>.</span></h1><p>Keep track of the spaces you have asked about and the replies from owners.</p></div><div className="page-title-icon"><ClipboardList size={23} /></div></div>
    <div className="summary-strip"><div><small>ALL REQUESTS</small><b>{bookings.length}</b></div><div><small>ACTIVE</small><b>{activeCount}</b></div><div><small>ACCEPTED</small><b>{bookings.filter((item) => item.status === 'ACCEPTED').length}</b></div></div>
    {error && <Notice onClose={() => setError('')}>{error}</Notice>}{notice && <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice>}
    <div className="list-section-heading"><div><h2>Request history</h2><p>Updates appear here when an owner responds.</p></div><button className="button button-outline button-small" onClick={load}><RotateCcw size={14} /> Refresh</button></div>
    {loading ? <Loader label="Loading your requests" /> : bookings.length ? <div className="request-list">{bookings.map((booking) => <article className="request-card" key={booking.id}><img src={imageUrl(booking.space.images?.[0]) || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=500&q=80'} alt={booking.space.name} onError={(e) => { e.currentTarget.style.display = 'none'; }} /><div className="request-main"><div className="request-heading"><h3>{booking.space.name}</h3><StatusPill status={booking.status} /></div><p><MapPin size={13} /> {booking.space.location} <span>·</span> {money(booking.space.rent)} / month</p><div className="request-meta"><span><CalendarDays size={13} /> Requested {new Date(booking.createdAt).toLocaleDateString()}</span><span><MessageCircle size={13} /> {booking.message || 'No message added'}</span></div></div><div className="request-actions">{['PENDING', 'ACCEPTED'].includes(booking.status) && <button className="text-action danger-action" disabled={busyId === booking.id} onClick={() => cancel(booking.id)}>{busyId === booking.id ? 'Cancelling…' : 'Cancel request'}</button>}<a className="text-action" href="#space-search" onClick={(e) => e.preventDefault()}>Request #{booking.id.slice(-6)} <ArrowUpRight size={13} /></a></div></article>)}</div> : <EmptyState icon={ClipboardList} title="No requests yet" description="When you find a space that feels right, send a request and it will appear here." action={<a href="/" className="button button-dark">Explore spaces <ArrowUpRight size={15} /></a>} />}
  </div>;
}
