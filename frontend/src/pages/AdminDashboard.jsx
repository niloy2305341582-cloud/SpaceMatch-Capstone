import { useEffect, useState } from 'react';
import { Activity, ArrowUpRight, Check, ClipboardCheck, Flag, RefreshCw, ShieldCheck, Users, X } from 'lucide-react';
import { api, imageUrl, money } from '../api';
import { EmptyState, Loader, Notice, StatusPill } from '../components/UI';

const tabs = [
  { id: 'listings', label: 'Listing review', icon: ClipboardCheck },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reports', label: 'Reports', icon: Flag },
  { id: 'bookings', label: 'Bookings', icon: Activity },
];

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [spaces, setSpaces] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('listings');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const [summary, listingData, userData, reportData, bookingData] = await Promise.all([
        api('/admin/overview'), api(`/admin/spaces${statusFilter ? `?status=${statusFilter}` : ''}`), api('/admin/users'), api('/admin/reports'), api('/admin/bookings'),
      ]);
      setOverview(summary); setSpaces(listingData); setUsers(userData); setReports(reportData); setBookings(bookingData);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [statusFilter]);

  async function moderateSpace(space, status) {
    setBusyId(space.id); setError('');
    try { await api(`/admin/spaces/${space.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); setNotice(`Listing ${status.toLowerCase()}.`); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }
  async function toggleUser(user) {
    setBusyId(user.id); setError('');
    try { await api(`/admin/users/${user.id}/active`, { method: 'PATCH', body: JSON.stringify({ isActive: !user.isActive }) }); setNotice(`Account ${user.isActive ? 'disabled' : 'enabled'}.`); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }
  async function resolveReport(report, status) {
    setBusyId(report.id); setError('');
    try { await api(`/admin/reports/${report.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); setNotice(`Report ${status.toLowerCase()}.`); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }

  return <div className="dashboard-page admin-page">
    <div className="page-title-row"><div><span className="eyebrow">PLATFORM OVERSIGHT</span><h1>Administration<span>.</span></h1><p>A clear view of the marketplace, its members and the content shared here.</p></div><div className="admin-shield"><ShieldCheck size={24} /></div></div>
    {overview && <div className="admin-stat-grid"><div><span>Total members</span><b>{overview.users}</b><small>{overview.owners} owners · {overview.renters} renters</small></div><div><span>Space listings</span><b>{overview.spaces}</b><small>{overview.pendingSpaces} awaiting review</small></div><div><span>Booking requests</span><b>{overview.bookings}</b><small>{overview.pendingBookings} pending response</small></div><div><span>Open reports</span><b>{overview.openReports}</b><small>Require attention</small></div></div>}
    {error && <Notice onClose={() => setError('')}>{error}</Notice>}{notice && <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice>}
    <div className="admin-tabs">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={16} /> {label}{id === 'reports' && overview?.openReports > 0 && <span className="tab-count">{overview.openReports}</span>}</button>)}</div>
    <div className="admin-panel-heading"><div><h2>{tabs.find((item) => item.id === tab)?.label}</h2><p>{tab === 'listings' ? 'Review owner submissions before they appear in public search.' : tab === 'users' ? 'View account roles and manage access.' : tab === 'reports' ? 'Review concerns raised by marketplace members.' : 'Monitor requests across the platform.'}</p></div><button className="icon-text-button" onClick={load}><RefreshCw size={14} /> Refresh</button></div>
    {loading ? <Loader label="Loading administration data" /> : <>
      {tab === 'listings' && <><div className="filter-tabs">{['PENDING', 'APPROVED', 'REJECTED', ''].map((status) => <button key={status || 'ALL'} className={statusFilter === status ? 'active' : ''} onClick={() => setStatusFilter(status)}>{status || 'All listings'}</button>)}</div>{spaces.length ? <div className="admin-list">{spaces.map((space) => <article className="admin-listing" key={space.id}><img src={imageUrl(space.images?.[0]) || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=500&q=80'} alt={space.name} /><div className="admin-listing-copy"><div className="owner-listing-title"><h3>{space.name}</h3><StatusPill status={space.status} /></div><p>{space.location} · {space.size} sq ft · {money(space.rent)} / month</p><small>Submitted by {space.owner.name} · {space.owner.email}</small><small>{space.description}</small></div><div className="admin-row-actions">{space.status !== 'APPROVED' && <button className="button button-dark button-small" disabled={busyId === space.id} onClick={() => moderateSpace(space, 'APPROVED')}><Check size={14} /> Approve</button>}{space.status !== 'REJECTED' && <button className="button button-outline button-small" disabled={busyId === space.id} onClick={() => moderateSpace(space, 'REJECTED')}><X size={14} /> Reject</button>}</div></article>)}</div> : <EmptyState icon={ClipboardCheck} title="Nothing to review" description="There are no listings in this status at the moment." />}</>}
      {tab === 'users' && <div className="table-wrap"><table className="data-table"><thead><tr><th>MEMBER</th><th>ROLE</th><th>JOINED</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{users.map((member) => <tr key={member.id}><td><b>{member.name}</b><small>{member.email}</small></td><td>{member.role.toLowerCase()}</td><td>{new Date(member.createdAt).toLocaleDateString()}</td><td><span className={`status-pill ${member.isActive ? 'status-approved' : 'status-rejected'}`}>{member.isActive ? 'active' : 'disabled'}</span></td><td><button className="text-action" disabled={busyId === member.id} onClick={() => toggleUser(member)}>{member.isActive ? 'Disable account' : 'Enable account'}</button></td></tr>)}</tbody></table></div>}
      {tab === 'reports' && (reports.length ? <div className="report-list">{reports.map((report) => <article className="report-card" key={report.id}><div className="report-icon"><Flag size={17} /></div><div className="report-copy"><div className="owner-listing-title"><b>{report.reason}</b><StatusPill status={report.status} /></div><p>Listing: <strong>{report.space.name}</strong> · Reported by {report.reporter.name}</p><small>{report.details || 'No additional details supplied.'}</small></div>{report.status === 'OPEN' && <div className="admin-row-actions"><button className="button button-dark button-small" onClick={() => resolveReport(report, 'RESOLVED')} disabled={busyId === report.id}>Resolve</button><button className="button button-outline button-small" onClick={() => resolveReport(report, 'DISMISSED')} disabled={busyId === report.id}>Dismiss</button></div>}</article>)}</div> : <EmptyState icon={Flag} title="No reports to review" description="Reports submitted by users will appear here." />)}
      {tab === 'bookings' && (bookings.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>SPACE</th><th>RENTER</th><th>OWNER</th><th>REQUESTED</th><th>STATUS</th></tr></thead><tbody>{bookings.map((booking) => <tr key={booking.id}><td><b>{booking.space.name}</b><small>{money(booking.space.rent)} / month</small></td><td>{booking.renter.name}<small>{booking.renter.email}</small></td><td>{booking.space.owner.name}</td><td>{new Date(booking.createdAt).toLocaleDateString()}</td><td><StatusPill status={booking.status} /></td></tr>)}</tbody></table></div> : <EmptyState icon={Activity} title="No booking activity yet" description="Booking requests from renters will appear here." />)}
    </>}
  </div>;
}
