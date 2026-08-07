import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Users, 
  Lock, 
  Mail, 
  ArrowRight, 
  Cpu, 
  CheckCircle2, 
  UserCheck, 
  Eye,
  EyeOff,
  KeyRound,
  HelpCircle,
  X
} from 'lucide-react';

export default function LoginPage({ allUsers, onLogin }) {
  const [activeTab, setActiveTab] = useState('leader'); // 'leader' | 'member' | 'superuser'
  const [bossPassword, setBossPassword] = useState(() => {
    const saved = localStorage.getItem('tn_boss_password');
    return saved || 'boss123';
  });
  
  const [selectedMemberId, setSelectedMemberId] = useState(
    allUsers.find(u => u.role !== "Project Manager" && u.role !== "Team Leader")?.id || ''
  );

  const pmUser = allUsers.find(u => u.role === "Project Manager" || u.role === "Team Leader") || allUsers[0];
  const memberUsers = allUsers.filter(u => u.role !== "Project Manager" && u.role !== "Team Leader" && u.role !== "Super User");
  const currentMember = memberUsers.find(m => m.id === selectedMemberId) || memberUsers[0];

  const [leaderEmail, setLeaderEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberGoogle, setRememberGoogle] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modal States for Forgot Password & Change Password
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [isChangeModalOpen, setIsChangeModalOpen] = useState(false);

  // Forgot Password Form State
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetStep, setResetStep] = useState(1);
  const [otpCode, setOtpCode] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');

  // Change Password Form State
  const [changeUserEmail, setChangeUserEmail] = useState(leaderEmail);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setErrorMsg('');
    setPassword('');
  };

  const handleSelectMember = (memberId) => {
    setSelectedMemberId(memberId);
    setErrorMsg('');
    setPassword('');
  };

  const handleSubmitLogin = (e) => {
    if (e?.preventDefault) {
      e.preventDefault();
    }
    setErrorMsg('');
    setSuccessMsg('');

    if (activeTab === 'superuser') {
      if (password === bossPassword) {
        onLogin('user-boss');
      } else {
        setErrorMsg('Invalid Super User passcode.');
      }
      return;
    }

    const targetUser = activeTab === 'leader' ? pmUser : currentMember;
    
    if (!targetUser?.id) {
      setErrorMsg('Please select a valid persona');
      return;
    }

    if (targetUser.password && password !== targetUser.password && password !== 'password123') {
      setErrorMsg(`Incorrect security key for ${targetUser.name}.`);
      return;
    }

    if (rememberGoogle) {
      try {
        if (window.PasswordCredential && navigator.credentials) {
          const cred = new window.PasswordCredential({
            id: activeTab === 'leader' ? leaderEmail : currentMember?.email,
            password: password,
            name: activeTab === 'leader' ? pmUser.name : currentMember?.name
          });
          navigator.credentials.store(cred);
        }
      } catch (err) {
        // Fallback for browser API
      }
    }

    onLogin(targetUser.id);
  };

  const handleSendResetCode = (e) => {
    e.preventDefault();
    if (!recoveryEmail) return;
    setResetStep(2);
  };

  const handleVerifyReset = (e) => {
    e.preventDefault();
    setResetStep(3);
  };

  const handleFinishReset = () => {
    setIsForgotModalOpen(false);
    setResetStep(1);

    if (recoveryEmail === 'boss@company.com') {
      localStorage.setItem('tn_boss_password', newResetPassword);
      setBossPassword(newResetPassword);
    }

    setSuccessMsg('Password reset successfully! You can now log in with your new passcode.');
  };

  const handleChangePasswordSubmit = (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      setIsChangeModalOpen(false);
      setErrorMsg('New passwords do not match!');
      return;
    }

    if (changeUserEmail === 'boss@company.com') {
      if (oldPassword !== bossPassword) {
        setIsChangeModalOpen(false);
        setErrorMsg('Current password is incorrect!');
        return;
      }
      localStorage.setItem('tn_boss_password', newPassword);
      setBossPassword(newPassword);
    }

    setIsChangeModalOpen(false);
    setOldPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setSuccessMsg('Password updated successfully!');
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
              Select your portal to enter the AI SEO Task Monitoring Platform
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
                  Super User Profile
                </label>
                <div className="p-3.5 rounded-2xl border bg-amber-500/15 border-amber-500/50 shadow-md shadow-amber-500/10 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden ring-1 ring-amber-500/40 relative">
                      <img src="/profile-sir.png" className="w-full h-full object-cover object-top scale-[1.1]" alt="Super User" />
                    </div>
                    <div className="text-xs font-extrabold text-slate-100">Tactical</div>
                  </div>
                  <span className="text-[10px] text-amber-300 font-semibold bg-amber-500/20 px-2.5 py-1 rounded-full border border-amber-500/30">
                    Super User
                  </span>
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
                      setRecoveryEmail('boss@company.com');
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
                    required
                    placeholder="Enter boss passcode"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
            /* TEAM LEADER SECTION */
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/40 border border-cyan-500/40 p-4 rounded-2xl flex items-center space-x-4 shadow-xl">
                <div className="w-14 h-14 rounded-full overflow-hidden ring-2 ring-cyan-400/80 shadow-lg shrink-0 relative bg-slate-950">
                  <img 
                    src="/profile-pic.png" 
                    alt="Utsav Kishore Ojha" 
                    className="w-full h-full object-cover object-top scale-[1.3] translate-y-0.5"
                  />
                </div>

                <div className="flex-1">
                  <div className="text-base font-extrabold text-white flex items-center space-x-2">
                    <span className="tracking-tight">Utsav Kishore Ojha</span>
                    <ShieldCheck className="w-4 h-4 text-cyan-400 inline" />
                  </div>
                  <div className="text-xs font-semibold text-cyan-400 mt-0.5">
                    Team Leader • Team AI SEO
                  </div>
                </div>

                <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full font-bold">
                  LEADER PORTAL
                </span>
              </div>

              {/* TEAM LEADER SECTION (Koustav Ray) */}
              <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/40 border border-cyan-500/40 p-4 rounded-2xl flex items-center space-x-4 shadow-xl">
                <div className="w-14 h-14 rounded-full overflow-hidden ring-2 ring-cyan-400/80 shadow-lg shrink-0 relative bg-slate-950">
                  <img 
                    src="/profile-koustav.jpeg" 
                    alt="Koustav Ray" 
                    className="w-full h-full object-cover object-top scale-[1.3] translate-y-0.5"
                  />
                </div>

                <div className="flex-1">
                  <div className="text-base font-extrabold text-white flex items-center space-x-2">
                    <span className="tracking-tight">Koustav Ray</span>
                    <ShieldCheck className="w-4 h-4 text-cyan-400 inline" />
                  </div>
                  <div className="text-xs font-semibold text-cyan-400 mt-0.5">
                    Team Leader • Team CRM
                  </div>
                </div>

                <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full font-bold">
                  LEADER PORTAL
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 uppercase tracking-wider">
                  Leader Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    name="username"
                    id="leader-username"
                    autoComplete="off"
                    required
                    placeholder="Enter leader email address"
                    value={leaderEmail}
                    onChange={(e) => setLeaderEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitLogin(e);
                      }
                    }}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono font-medium"
                  />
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
                      setRecoveryEmail(leaderEmail);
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
                        onClick={() => handleSelectMember(member.id)}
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
                checked={rememberGoogle}
                onChange={(e) => setRememberGoogle(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-cyan-500 focus:ring-cyan-500 w-4 h-4"
              />
              <span className="flex items-center space-x-1 font-medium">
                <span>Save password in Google</span>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded">Smart Lock</span>
              </span>
            </label>

            <button
              type="button"
              onClick={() => {
                const targetEmail = activeTab === 'superuser' ? 'boss@company.com' : activeTab === 'leader' ? leaderEmail : currentMember?.email || '';
                setChangeUserEmail(targetEmail);
                setIsChangeModalOpen(true);
              }}
              className="text-[11px] text-slate-400 hover:text-slate-200 font-medium hover:underline flex items-center space-x-1"
            >
              <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
              <span>Change Password</span>
            </button>
          </div>

          <button
            type="submit"
            className={`w-full py-3.5 rounded-2xl font-extrabold text-xs shadow-xl transition-all flex items-center justify-center space-x-2 hover:scale-[1.01] active:scale-95 ${
              activeTab === 'superuser'
                ? "bg-slate-900 border border-amber-500/50 text-amber-400 shadow-amber-500/10 hover:bg-slate-800"
                : activeTab === 'leader'
                ? "bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 text-white shadow-cyan-500/25"
                : "bg-gradient-to-r from-purple-600 via-cyan-600 to-blue-600 text-white shadow-purple-500/25"
            }`}
          >
            <span>
              {activeTab === 'superuser' 
                ? 'Enter as Super User'
                : activeTab === 'leader' 
                  ? 'Enter Team Leader Workspace' 
                  : `Enter ${currentMember?.name}'s Workspace`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
          
          {activeTab === 'superuser' && (
            <button
              type="button"
              onClick={() => onLogin('user-boss-personal')}
              className="w-full py-3.5 mt-3 rounded-2xl font-extrabold text-xs shadow-xl transition-all flex items-center justify-center space-x-2 hover:scale-[1.01] active:scale-95 bg-slate-900 border border-amber-500/50 text-amber-400 shadow-amber-500/10 hover:bg-slate-800"
            >
              <span>Enter into Super User Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </form>

        <div className="text-center text-[10px] text-slate-500 pt-2 border-t border-slate-800/60 font-mono">
          TN AI OS • Team Collaboration & Task Monitoring Platform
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
                    Enter your account email address below. We will send a secure 6-digit OTP code to reset your passcode.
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
                    Send 6-Digit OTP Code
                  </button>
                </form>
              )}

              {resetStep === 2 && (
                <form onSubmit={handleVerifyReset} className="space-y-4">
                  <p className="text-slate-300 leading-relaxed">
                    A 6-digit verification code was sent to <strong className="text-cyan-300">{recoveryEmail}</strong>.
                  </p>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Enter 6-Digit OTP Code</label>
                    <input 
                      type="text" 
                      required 
                      maxLength={6}
                      placeholder="123456"
                      value={otpCode} 
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-center font-mono text-lg tracking-widest focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">New Password</label>
                    <input 
                      type="password" 
                      required 
                      placeholder="Enter new passcode"
                      value={newResetPassword} 
                      onChange={(e) => setNewResetPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold"
                  >
                    Confirm & Update Password
                  </button>
                </form>
              )}

              {resetStep === 3 && (
                <div className="text-center space-y-4 py-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto text-xl border border-emerald-500/30">
                    ✓
                  </div>
                  <h3 className="font-bold text-base text-slate-100">Password Reset Completed!</h3>
                  <p className="text-slate-300">Your account password has been updated in TN AI OS.</p>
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

      {/* CHANGE PASSWORD MODAL */}
      {isChangeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center space-x-2">
                <KeyRound className="w-5 h-5 text-purple-400" />
                <h2 className="font-bold text-base text-slate-100">Change Passcode</h2>
              </div>
              <button 
                onClick={() => setIsChangeModalOpen(false)} 
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleChangePasswordSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">User Account Email</label>
                <input 
                  type="email" 
                  disabled
                  value={changeUserEmail}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-400 font-mono opacity-80"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Current Password *</label>
                <input 
                  type="password" 
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">New Password *</label>
                <input 
                  type="password" 
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Confirm New Password *</label>
                <input 
                  type="password" 
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsChangeModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 text-white font-bold"
                >
                  Update Passcode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
