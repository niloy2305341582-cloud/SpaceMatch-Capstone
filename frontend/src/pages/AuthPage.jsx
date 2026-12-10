import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../auth';
import { Notice } from '../components/UI';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'RENTER' });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const user = isRegister ? await register(form) : await login({ email: form.email, password: form.password });
      const requested = params.get('next');
      navigate(requested || (user.role === 'OWNER' ? '/owner' : user.role === 'ADMIN' ? '/admin' : '/'), { replace: true });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="auth-page">
      <div className="auth-story"><span className="eyebrow">A GOOD PLACE TO BEGIN</span><h1>Every good idea<br />needs <em>room to grow.</em></h1><p>Find a space that feels right for the business you are building. Or share a space that is ready for its next chapter.</p><div className="auth-story-image"><img src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1300&q=85" alt="Small independent café interior" /><span>LOCAL SPACES. REAL POSSIBILITIES.</span></div></div>
      <div className="auth-form-side"><div className="auth-form-wrap"><span className="eyebrow">{isRegister ? 'JOIN THE MARKETPLACE' : 'WELCOME BACK'}</span><h2>{isRegister ? 'Create your account' : 'Sign in to SpaceMatch'}</h2><p>{isRegister ? 'A few details and you are ready to get started.' : 'Pick up where your next idea begins.'}</p>
        {error && <Notice onClose={() => setError('')}>{error}</Notice>}
        <form className="stack-form" onSubmit={submit}>
          {isRegister && <label className="field"><span>Your name</span><div className="input-with-icon"><UserRound size={16} /><input value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="e.g. Rahim Ahmed" required minLength="2" /></div></label>}
          <label className="field"><span>Email address</span><div className="input-with-icon"><Mail size={16} /><input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" required /></div></label>
          <label className="field"><span>Password</span><div className="input-with-icon"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} required minLength={isRegister ? 8 : 1} /><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          {isRegister && <label className="field"><span>How will you use SpaceMatch?</span><select value={form.role} onChange={(e) => update('role', e.target.value)}><option value="RENTER">I am looking for a space</option><option value="OWNER">I have a space to list</option></select></label>}
          <button className="button button-dark button-full auth-submit" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
        </form>
        <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to SpaceMatch?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></div>
        {!isRegister && <div className="demo-access"><b>Want to explore the demo?</b><p>Demo accounts and passwords are listed in the project README. Use the owner, renter or admin account to see each workspace.</p></div>}
      </div></div>
    </div>
  );
}
