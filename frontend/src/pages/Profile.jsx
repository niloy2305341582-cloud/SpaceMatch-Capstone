import { useState } from 'react';
import { ArrowRight, Mail, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { Notice } from '../components/UI';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setSuccess('');
    try { const updated = await api('/users/me', { method: 'PATCH', body: JSON.stringify({ name, phone }) }); updateUser(updated); setSuccess('Your profile has been updated.'); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <div className="dashboard-page profile-page"><div className="page-title-row"><div><span className="eyebrow">ACCOUNT SETTINGS</span><h1>Your profile<span>.</span></h1><p>Keep your contact details current so other members can reach you when needed.</p></div><div className="page-title-icon"><UserRound size={23} /></div></div>
    {error && <Notice onClose={() => setError('')}>{error}</Notice>}{success && <Notice type="success" onClose={() => setSuccess('')}>{success}</Notice>}
    <div className="profile-layout"><section className="profile-card"><div className="profile-avatar">{user?.name?.slice(0, 1).toUpperCase()}</div><h2>{user?.name}</h2><p>{user?.email}</p><span className="role-chip"><ShieldCheck size={13} /> {user?.role?.toLowerCase()} account</span><div className="profile-divider" /><div className="profile-detail"><Mail size={15} /><span>{user?.email}</span></div><div className="profile-detail"><Phone size={15} /><span>{user?.phone || 'No phone number added'}</span></div></section>
      <section className="profile-edit"><span className="eyebrow">PERSONAL INFORMATION</span><h2>Contact details</h2><p>These details are connected to your SpaceMatch account.</p><form className="stack-form" onSubmit={submit}><label className="field"><span>Full name</span><input value={name} onChange={(e) => setName(e.target.value)} required minLength="2" /></label><label className="field"><span>Email address</span><input value={user?.email || ''} disabled /></label><label className="field"><span>Phone number</span><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880 1XXX-XXXXXX" /></label><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save changes'} <ArrowRight size={15} /></button></form></section></div>
  </div>;
}
