import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Users, 
  Lock, 
  ArrowRight, 
  Cpu, 
  CheckCircle2, 
  UserCheck, 
  Eye,
  EyeOff,
  HelpCircle,
  X
} from 'lucide-react';
import { signIn, signUp, sendResetEmail, setRememberMe as setAuthPersistence } from '../services/authService';

// Role-selector login UI wired to the real Firebase backend: each persona signs
// in with their account email + password via authService. Brand-new members
// activate their account (optionally consuming an admin invite) through the
// manual signup form below, and the App's onAuthChange listener drives the
// session transition.

export default function LoginPage({ allUsers, onLogin }) {
  const [activeTab, setActiveTab] = useState('leader'); // 'leader' | 'member' | 'superuser'
  const [selectedMemberId, setSelectedMemberId] = useState(
    allUsers.find(u => u.role !== "Project Manager" && u.role !== "Team Leader")?.id || ''
  );

  // Team Leader profiles are selectable — same pattern as the Team Member picker
  const leaderUsers = allUsers.filter(u => u.role === "Project Manager" || u.role === "Team Leader");
  const memberUsers = allUsers.filter(u => u.role !== "Project Manager" && u.role !== "Team Leader" && u.role !== "Super User");
  const currentMember = memberUsers.find(m => m.id === selectedMemberId) || memberUsers[0];

  const [selectedLeaderId, setSelectedLeaderId] = useState(leaderUsers[0]?.id || '');
  const currentLeader = leaderUsers.find(l => l.id === selectedLeaderId) || leaderUsers[0];

  // Super User profiles are selectable too — same picker pattern
  const superUserUsers = allUsers.filter(u => u.role === "Super User");
  const [selectedSuperUserId, setSelectedSuperUserId] = useState(superUserUsers[0]?.id || '');
  const currentSuperUser = superUserUsers.find(s => s.id === selectedSuperUserId) || superUserUsers[0];

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true); // "Remember me" → session survives browser restarts
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal States for Forgot Password
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  // Forgot Password Form State
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetStep, setResetStep] = useState(1);

  // Manual account activation (admin-invited members sign up with their own email)
  const [isSignupOpen, setIsSignupOpen] = useState(false);
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setErrorMsg('');
    setPassword('');
  };

  // After picking a profile, jump focus to the passcode so the login flow is
  // fully keyboard-driven: select (Tab/Enter) → type passcode → Enter to submit.
  const focusPasscode = () => {
    setTimeout(() => {
      const el = document.getElementById(
        activeTab === 'leader' ? 'leader-password' : activeTab === 'member' ? 'member-password' : 'super-password'
      );
      el?.focus();
    }, 0);
  };

  const handleSelectMember = (memberId) => {
    setSelectedMemberId(memberId);
    setErrorMsg('');
    setPassword('');
    focusPasscode();
  };

  const handleSelectLeader = (leaderId) => {
    setSelectedLeaderId(leaderId);
    setErrorMsg('');
    setPassword('');
    focusPasscode();
  };

  const handleSelectSuperUser = (superUserId) => {
    setSelectedSuperUserId(superUserId);
    setErrorMsg('');
    setPassword('');
    focusPasscode();
  };

  // Which email belongs to the active portal
  const resolveEmail = () => {
    if (activeTab === 'superuser') return currentSuperUser?.email || '';
    if (activeTab === 'leader') return currentLeader?.email || '';
    return currentMember?.email || '';
  };

  const handleSubmitLogin = async (e) => {
    if (e?.preventDefault) {
      e.preventDefault();
    }
    setErrorMsg('');
    setSuccessMsg('');
    setIsSubmitting(true);

    const email = resolveEmail();

    if (!email || !password) {
      setErrorMsg('Please enter your account email and passcode.');
      setIsSubmitting(false);
      return;
    }

    try {
      await setAuthPersistence(rememberMe);
      await signIn(email, password);
      if (onLogin) onLogin(email);
      // session transition is handled by App's onAuthChange listener
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setErrorMsg('Invalid credentials. Check your email and passcode, or create an account first.');
      } else if (code === 'auth/invalid-email') {
        setErrorMsg('Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg('Too many attempts. Please try again later.');
      } else {
        setErrorMsg('Sign in failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Manual activation: lets admin-invited members (or anyone) sign up with an
  // arbitrary email — the persona picker only lists pre-seeded accounts.
  const handleManualSignup = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!signupEmail || signupPassword.length < 6) {
      setErrorMsg('Enter a valid email and a passcode of at least 6 characters.');
      return;
    }
    if (signupPassword !== signupConfirm) {
      setErrorMsg('Passcodes do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      await setAuthPersistence(rememberMe);
      await signUp(signupEmail, signupPassword);
      setSuccessMsg('Account activated successfully! Logging you in...');
      setIsSignupOpen(false);
      setSignupEmail(''); setSignupPassword(''); setSignupConfirm('');
      if (onLogin) onLogin(signupEmail);
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/email-already-in-use') {
        setErrorMsg('An account with this email already exists. Sign in instead.');
      } else if (code === 'auth/weak-password') {
        setErrorMsg('Passcode must be at least 6 characters.');
      } else if (code === 'auth/invalid-email') {
        setErrorMsg('Please enter a valid email address.');
      } else {
        setErrorMsg('Could not activate account. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    if (!recoveryEmail) return;
    setErrorMsg('');
    try {
      await sendResetEmail(recoveryEmail);
      setResetStep(2);
    } catch (err) {
      setErrorMsg('Could not send reset email. Check the address and try again.');
    }
  };

  const handleFinishReset = () => {
    setIsForgotModalOpen(false);
    setResetStep(1);
    setSuccessMsg('Password reset email sent! Check your inbox to set a new passcode.');
  };

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden select-none">
      {/* Background Glow Graphics */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-cyan-500/10 rounded-full blur-[160px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-10 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[140px] pointer-events-none"></div>

      <div className="w-full max-w-xl glass-panel border border-slate-800/90 rounded-3xl p-6 sm:p-9 shadow-2xl relative z-10 space-y-7 backdrop-blur-2xl">
        {/* Header */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 p-0.5 shadow-2xl shadow-cyan-500/30">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Cpu className="w-8 h-8 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
              TN NEXORA - TASK PORTAL
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto font-medium">
              Select your portal to enter the team collaboration & task monitoring platform
            </p>
          </div>
        </div>

        {/* Role Selector Tabs (Team Leader vs Team Member) */}
        <div className="grid grid-cols-2 gap-2 bg-slate-950/90 p-1.5 rounded-2xl border border-slate-800">
          <button
            type="button"
            onClick={() => handleSelectTab('leader')}
            className={`py-3 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-2 ${
              activeTab === 'leader'
                ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/50 text-cyan-300 shadow-lg shadow-cyan-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
            }`}
          >
            <ShieldCheck className={`w-4 h-4 ${activeTab === 'leader' ? 'text-cyan-400' : 'text-slate-500'}`} />
            <span>Team Leader Section</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('member')}
            className={`py-3 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-2 ${
              activeTab === 'member'
                ? "bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border border-purple-500/50 text-purple-300 shadow-lg shadow-purple-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
            }`}
          >
            <Users className={`w-4 h-4 ${activeTab === 'member' ? 'text-purple-400' : 'text-slate-500'}`} />
            <span>Team Member Section</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('superuser')}
            className={`py-3 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-2 col-span-2 ${
              activeTab === 'superuser'
                ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/50 text-amber-300 shadow-lg shadow-amber-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
            }`}
          >
            <UserCheck className={`w-4 h-4 ${activeTab === 'superuser' ? 'text-amber-400' : 'text-slate-500'}`} />
            <span>Super User Panel</span>
          </button>
        </div>

        {/* Messages */}
        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3 rounded-xl text-xs font-medium text-center">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 p-3 rounded-xl text-xs font-medium text-center flex items-center justify-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmitLogin} method="POST" className="space-y-5">
          {activeTab === 'superuser' ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-gradient-to-r from-amber-950/40 to-orange-950/40 border border-amber-500/40 p-4 rounded-2xl flex flex-col space-y-2 shadow-xl text-center">
                 <div className="text-amber-400 font-extrabold text-sm flex items-center justify-center space-x-2">
                   <UserCheck className="w-5 h-5" />
                   <span>Super User Panel</span>
                 </div>
                 <p className="text-xs text-amber-200/60">Advanced access control for system administration.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 uppercase tracking-wider">
                  Select Super User Profile
                </label>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {superUserUsers.map(su => {
                    const isSelected = selectedSuperUserId === su.id;
                    return (
                      <div
                        key={su.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectSuperUser(su.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectSuperUser(su.id);
                          }
                        }}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? "bg-amber-500/15 border-amber-500/50 shadow-md shadow-amber-500/10"
                            : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-900/60"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <img src={su.photo} className="w-9 h-9 rounded-xl object-cover ring-1 ring-amber-500/30" alt="" />
                          <div className="text-xs font-extrabold text-slate-100">{su.name}</div>
                        </div>
                        <span className="text-[10px] text-amber-300 font-semibold bg-amber-500/20 px-2.5 py-1 rounded-full border border-amber-500/30">
                          SUPER USER
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Super User Passcode
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryEmail(currentSuperUser?.email || '');
                      setIsForgotModalOpen(true);
                    }}
                    className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    id="super-password"
                    name="password"
                    autoComplete="new-password"
                    required
                    autoFocus
                    placeholder="Enter boss passcode"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitLogin(e);
                      }
                    }}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          ) : activeTab === 'leader' ? (
            /* TEAM LEADER SECTION — profile select + passcode (mirrors the Team Member tab) */
            <div className="space-y-4 animate-in fade-in duration-200">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 uppercase tracking-wider">
                  Select Team Leader
                </label>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {leaderUsers.map(leader => {
                    const isSelected = selectedLeaderId === leader.id;
                    return (
                      <div
                        key={leader.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectLeader(leader.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectLeader(leader.id);
                          }
                        }}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? "bg-cyan-500/15 border-cyan-500/50 shadow-md shadow-cyan-500/10"
                            : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-900/60"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <img src={leader.photo} className="w-9 h-9 rounded-xl object-cover ring-1 ring-cyan-500/30" alt="" />
                          <div className="text-xs font-extrabold text-slate-100">{leader.name}</div>
                        </div>
                        <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full font-bold">
                          LEADER PORTAL
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Passcode / Security Key
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryEmail(currentLeader?.email || '');
                      setIsForgotModalOpen(true);
                    }}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    id="leader-password"
                    autoComplete="new-password"
                    required
                    autoFocus
                    placeholder="Enter your passcode"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitLogin(e);
                      }
                    }}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* TEAM MEMBER SECTION — Clean list without subtext below names */
            <div className="space-y-4 animate-in fade-in duration-200">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 uppercase tracking-wider">
                  Select Team Member
                </label>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {memberUsers.map(member => {
                    const isSelected = selectedMemberId === member.id;
                    return (
                      <div
                        key={member.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectMember(member.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectMember(member.id);
                          }
                        }}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected 
                            ? "bg-purple-500/15 border-purple-500/50 shadow-md shadow-purple-500/10" 
                            : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-900/60"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <img src={member.photo} className="w-9 h-9 rounded-xl object-cover ring-1 ring-purple-500/30" alt="" />
                          {/* Clean Name only — no subtext line below */}
                          <div className="text-xs font-extrabold text-slate-100">{member.name}</div>
                        </div>

                        {/* Role Badge beside name */}
                        <span className="text-[10px] text-purple-300 font-semibold bg-purple-500/20 px-2.5 py-1 rounded-full border border-purple-500/30">
                          {member.role}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Passcode / Security Key
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryEmail(currentMember?.email || '');
                      setIsForgotModalOpen(true);
                    }}
                    className="text-[11px] text-purple-400 hover:text-purple-300 font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    id="member-password"
                    autoComplete="new-password"
                    required
                    autoFocus
                    placeholder="Enter your passcode"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitLogin(e);
                      }
                    }}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-purple-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Google Password Manager & Change Password Controls */}
          <div className="pt-1 flex items-center justify-between text-xs">
            <label className="flex items-center space-x-2 text-slate-300 cursor-pointer hover:text-white transition-colors">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <span className="flex items-center space-x-1 font-medium">
                <span>Remember me</span>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded">
                  {rememberMe ? 'Session persists' : 'Session only'}
                </span>
              </span>
            </label>

            <span className="text-[11px] text-slate-600">Forgot password? Use the link above ↑</span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3.5 rounded-2xl font-extrabold text-xs shadow-xl transition-all flex items-center justify-center space-x-2 hover:scale-[1.01] active:scale-95 disabled:opacity-60 disabled:hover:scale-100 ${
              activeTab === 'superuser'
                ? "bg-slate-900 border border-amber-500/50 text-amber-400 shadow-amber-500/10 hover:bg-slate-800"
                : activeTab === 'leader'
                ? "bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 text-white shadow-cyan-500/25"
                : "bg-gradient-to-r from-purple-600 via-cyan-600 to-blue-600 text-white shadow-purple-500/25"
            }`}
          >
            <span>
              {isSubmitting
                ? 'Authenticating...'
                : activeTab === 'superuser' 
                ? 'Enter as Super User'
                : activeTab === 'leader' 
                  ? 'Enter Team Leader Workspace' 
                  : `Enter ${currentMember?.name}'s Workspace`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Account activation — a SEPARATE form (HTML forbids nested <form>s) */}
        {!isSignupOpen ? (
            <button
              type="button"
              onClick={() => setIsSignupOpen(true)}
              disabled={isSubmitting}
              className="w-full text-[11px] text-slate-500 hover:text-cyan-300 font-medium transition-colors"
            >
              New member? Activate your account with an email &amp; passcode
            </button>
          ) : (
            <form onSubmit={handleManualSignup} className="space-y-3 animate-in fade-in duration-200 bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-semibold">Activate Account</div>
              <input
                type="email"
                required
                placeholder="Your email address"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Passcode (6+ chars)"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                />
                <input
                  type="password"
                  required
                  placeholder="Confirm passcode"
                  value={signupConfirm}
                  onChange={(e) => setSignupConfirm(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs disabled:opacity-60"
                >
                  {isSubmitting ? 'Activating...' : 'Activate Account'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsSignupOpen(false)}
                  className="px-3 py-2.5 rounded-xl border border-slate-800 text-slate-400 text-xs hover:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

        <div className="text-center text-[10px] text-slate-500 pt-2 border-t border-slate-800/60 font-mono">
          TN NEXORA • Team Collaboration & Task Monitoring Platform
        </div>
      </div>

      {/* FORGOT PASSWORD MODAL */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-cyan-400" />
                <h2 className="font-bold text-base text-slate-100">Reset Account Password</h2>
              </div>
              <button 
                onClick={() => { setIsForgotModalOpen(false); setResetStep(1); }} 
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {resetStep === 1 && (
                <form onSubmit={handleSendResetCode} className="space-y-4">
                  <p className="text-slate-300 leading-relaxed">
                    Enter your account email address below. We will send a secure password reset link to your inbox.
                  </p>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Account Email Address</label>
                    <input 
                      type="email" 
                      required 
                      value={recoveryEmail} 
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
                  >
                    Send Password Reset Link
                  </button>
                </form>
              )}

              {resetStep === 2 && (
                <div className="text-center space-y-4 py-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto text-xl border border-emerald-500/30">
                    ✓
                  </div>
                  <h3 className="font-bold text-base text-slate-100">Reset Email Sent!</h3>
                  <p className="text-slate-300">
                    A password reset link was sent to <strong className="text-cyan-300">{recoveryEmail}</strong>. Follow the link to set a new passcode.
                  </p>
                  <button
                    onClick={handleFinishReset}
                    className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
                  >
                    Back to Login
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
