import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { Home, Bell, MessageCircle, Search, CalendarDays, BookOpen, BrainCircuit, Trophy, Users, ChevronRight, Plus, Sparkles, Send, Flame, Clock3, GraduationCap, FileText, Layers, Target, X, CheckCircle2, ArrowUpRight, LogOut } from 'lucide-react';

type Task = { id: string; title: string; subject: string; completed: boolean };
type Profile = { id: string; username: string; display_name: string; education_level: string | null; grade_year: string | null; curriculum: string | null; country: string | null };
const nav = [{label:'Home',icon:Home},{label:'My learning',icon:BookOpen},{label:'AI Tutor',icon:BrainCircuit},{label:'Reminders',icon:CalendarDays},{label:'Friends',icon:Users}];

function AuthScreen() {
  const [mode,setMode]=useState<'signup'|'signin'>('signup');
  const [username,setUsername]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  async function submit(e:FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    const clean=username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(clean)) { setError('Username must be 3–20 characters: letters, numbers or _.'); setBusy(false); return; }
    try {
      if (mode==='signup') {
        const {data,error:authError}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{username:clean,display_name:displayName.trim()||clean}}});
        if(authError) throw authError;
        if(data.session) setMessage('Account created. Loading your learning space…');
        else setMessage('Check your email to confirm your account, then come back and sign in.');
      } else {
        const {error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(authError) throw authError;
      }
    } catch(err) { setError(err instanceof Error?err.message:'Could not authenticate. Please try again.'); }
    finally { setBusy(false); }
  }
  return <main className="auth-screen"><div className="auth-card"><div className="auth-brand"><span className="brand-mark"><GraduationCap size={23}/></span><span>EduRealm</span></div><div className="auth-eyebrow">YOUR LEARNING UNIVERSE</div><h1>{mode==='signup'?'Create your account':'Welcome back'}</h1><p>{mode==='signup'?'One account to keep your learning in sync across devices.':'Sign in to continue where you left off.'}</p><div className="auth-tabs"><button className={mode==='signup'?'selected':''} onClick={()=>{setMode('signup');setError('');setMessage('')}}>Sign up</button><button className={mode==='signin'?'selected':''} onClick={()=>{setMode('signin');setError('');setMessage('')}}>Log in</button></div><form onSubmit={submit} className="auth-form">{mode==='signup'&&<><label>Username<input required minLength={3} maxLength={20} value={username} onChange={e=>setUsername(e.target.value)} placeholder="e.g. learner_01" autoComplete="username"/></label><label>Display name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="What should we call you?"/></label></>}<label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label><label>Password<input required type="password" minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete={mode==='signup'?'new-password':'current-password'}/></label><button className="auth-submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':'Log in'} <ChevronRight size={17}/></button></form>{error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-message">{message}</div>}<small className="auth-foot">Your account uses Supabase authentication. Never share your password.</small></div></main>;
}

export default function App(){
  const [session,setSession]=useState<Session|null>(null);
  const [authReady,setAuthReady]=useState(false);
  const [profile,setProfile]=useState<Profile|null>(null);
  const [tasks,setTasks]=useState<Task[]>([]);
  const [tasksReady,setTasksReady]=useState(false);
  const [active,setActive]=useState('Home');
  const [chat,setChat]=useState<{role:string;text:string}[]>([{role:'assistant',text:'Hey! I’m your EduRealm AI Tutor. What are we learning today?'}]);
  const [prompt,setPrompt]=useState('');
  const [grade,setGrade]=useState('Grade 5');
  const [showProfile,setShowProfile]=useState(false);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthReady(true)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);setAuthReady(true)});
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(!session){setProfile(null);setTasks([]);setTasksReady(false);return;}
    let cancelled=false;
    async function load(){
      setTasksReady(false);
      const {data:profileData,error:profileError}=await supabase.from('profiles').select('*').eq('id',session!.user.id).maybeSingle();
      if(profileError){setNotice('Could not load your profile: '+profileError.message);return;}
      let p=profileData as Profile|null;
      if(!p){
        const meta=session!.user.user_metadata||{};
        const uname=String(meta.username||session!.user.email?.split('@')[0]||'learner').toLowerCase().replace(/[^a-z0-9_]/g,'_').slice(0,20);
        const {data:created,error:createError}=await supabase.from('profiles').insert({id:session!.user.id,username:uname,display_name:String(meta.display_name||uname)}).select('*').single();
        if(createError){setNotice('Profile setup issue: '+createError.message);return;}
        p=created as Profile;
      }
      const {data:taskData,error:taskError}=await supabase.from('study_tasks').select('id,title,subject,completed').eq('user_id',session!.user.id).order('created_at',{ascending:true});
      if(cancelled)return;
      if(taskError)setNotice('Could not load your tasks: '+taskError.message);
      setProfile(p);
      setGrade(p?.grade_year||p?.education_level||'Grade 5');
      setTasks((taskData||[]) as Task[]);
      setTasksReady(true);
    }
    void load();
    return ()=>{cancelled=true};
  },[session]);
  const completed=tasks.filter(t=>t.completed).length;
  const progress=tasks.length?Math.round(completed/tasks.length*100):0;
  const today=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  const greeting=useMemo(()=>{const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening'},[]);
  async function toggleTask(id:string,done:boolean){if(!session)return;const {error}=await supabase.from('study_tasks').update({completed:!done}).eq('id',id).eq('user_id',session.user.id);if(error){setNotice(error.message);return;}setTasks(prev=>prev.map(t=>t.id===id?{...t,completed:!done}:t));}
  async function addTask(){if(!session)return;const title=window.prompt('What do you want to study?');if(!title?.trim())return;const {data,error}=await supabase.from('study_tasks').insert({user_id:session.user.id,title:title.trim(),subject:'Personal'}).select('id,title,subject,completed').single();if(error){setNotice(error.message);return;}setTasks(prev=>[...prev,data as Task]);}
  async function sendChat(){const q=prompt.trim();if(!q)return;setChat(c=>[...c,{role:'user',text:q}]);setPrompt('');try{const r=await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:q,grade})});const data=await r.json();if(!r.ok)throw new Error(data.error||'Tutor API is not configured yet.');setChat(c=>[...c,{role:'assistant',text:data.reply||'I could not generate a reply.'}]);}catch(err){setChat(c=>[...c,{role:'assistant',text:err instanceof Error?err.message:'AI Tutor is temporarily unavailable.'}]);}}
  async function saveGrade(next:string){setGrade(next);if(!session)return;const {error}=await supabase.from('profiles').update({grade_year:next}).eq('id',session.user.id);if(error)setNotice(error.message);}
  async function signOut(){await supabase.auth.signOut();}
  if(!authReady)return <main className="auth-screen"><div className="auth-card auth-loading">Loading EduRealm…</div></main>;
  if(!session)return <AuthScreen/>;
  const learner=profile?.display_name||profile?.username||'learner';
  return <div className="app-shell">
    <header className="topbar"><a className="brand" onClick={()=>setActive('Home')}><span className="brand-mark"><GraduationCap size={22}/></span><span>EduRealm</span></a><nav className="topnav">{nav.map(n=><button key={n.label} className={active===n.label?'nav-item active':'nav-item'} onClick={()=>setActive(n.label)}><n.icon size={17}/><span>{n.label}</span></button>)}</nav><div className="top-actions"><button className="icon-btn" aria-label="Search" onClick={()=>setNotice('Friend search will be enabled in the next social update.')}><Search/></button><button className="icon-btn" aria-label="Notifications" onClick={()=>setNotice('You are all caught up!')}><Bell/></button><button className="avatar" onClick={()=>setShowProfile(!showProfile)}>{learner.slice(0,1).toUpperCase()}</button></div></header>
    {showProfile&&<div className="profile-pop"><strong>@{profile?.username}</strong><label>Learning level<select value={grade} onChange={e=>void saveGrade(e.target.value)}>{['Primary','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8','Grade 9','Grade 10','Grade 11','Grade 12','University','Other'].map(x=><option key={x}>{x}</option>)}</select></label><small>Progress syncs to your EduRealm account.</small><button className="signout-btn" onClick={()=>void signOut()}><LogOut size={15}/> Sign out</button></div>}
    <main className="dashboard"><section className="welcome-row"><div><div className="eyebrow">{today}</div><h1>{greeting}, {learner} <span className="wave">✦</span></h1><p>Ready to make today a little more productive?</p></div><button className="grade-pill" onClick={()=>setShowProfile(!showProfile)}><GraduationCap size={16}/>{grade}<ChevronRight size={15}/></button></section>
    {notice&&<div className="notice" onClick={()=>setNotice('')}>{notice}<X size={15}/></div>}
    <section className="stats-grid"><article className="stat-card lavender"><div className="stat-icon"><Flame/></div><div><span>Study streak</span><strong>Start today</strong><small>Build a steady study habit</small></div><span className="stat-art">✦</span></article><article className="stat-card mint"><div className="stat-icon"><Target/></div><div><span>Today's progress</span><strong>{progress}%</strong><small>{completed} of {tasks.length} tasks complete</small></div><div className="ring" style={{'--p':progress+'%'} as React.CSSProperties}><b>{progress}%</b></div></article><article className="stat-card peach"><div className="stat-icon"><Clock3/></div><div><span>Focus time</span><strong>Track soon</strong><small>Focus sessions are coming next</small></div><span className="stat-art">◷</span></article></section>
    <section className="content-grid"><div className="main-column"><article className="panel tasks-panel"><div className="panel-head"><div><span className="eyebrow">YOUR PLAN</span><h2>Today's learning</h2></div><button className="text-action" onClick={()=>void addTask()}><Plus size={16}/> Add task</button></div><div className="task-list">{!tasksReady?<div className="empty-tasks">Syncing your tasks…</div>:tasks.length===0?<div className="empty-tasks">No tasks yet. Add your first study task.</div>:tasks.map(t=><div className={'task '+(t.completed?'done':'')} key={t.id}><button className="check" onClick={()=>void toggleTask(t.id,t.completed)}>{t.completed?<CheckCircle2 size={21}/>:<span/>}</button><div className="task-copy"><strong>{t.title}</strong><small>{t.subject}</small></div><span className="task-status">{t.completed?'Done':'To do'}</span></div>)}</div><button className="bottom-link" onClick={()=>setActive('Reminders')}>View all reminders <ArrowUpRight size={15}/></button></article>
    <article className="panel subjects-panel"><div className="panel-head"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Your subjects</h2></div><button className="subtle-link" onClick={()=>setActive('My learning')}>Explore all <ChevronRight size={16}/></button></div><div className="subject-grid">{['Mathematics','English','Science','Social Studies'].map((s,i)=>{const colors=['blue','pink','green','gold'];const icons=[BrainCircuit,FileText,Sparkles,BookOpen];const I=icons[i];return <button className={'subject-card '+colors[i]} key={s} onClick={()=>setNotice('Curriculum-based subject selection is the next learning update.')}><span className="subject-icon"><I size={21}/></span><strong>{s}</strong><small>Explore lessons and practice</small><ChevronRight size={16}/></button>})}</div></article>
    <article className="challenge-card"><div className="challenge-icon"><Trophy size={25}/></div><div className="challenge-copy"><span className="eyebrow">STREAK ARENA</span><h2>Make a promise to your future self.</h2><p>Set a study goal, track your consistency, and celebrate when you complete it. No wagers or penalties.</p><button className="white-btn" onClick={()=>setNotice('Study challenges will be connected to your learning progress next.')}>Create a challenge <ChevronRight size={16}/></button></div><div className="challenge-spark">✧</div></article></div>
    <aside className="side-column"><article className="tutor-card"><div className="tutor-top"><div className="tutor-badge"><Sparkles size={20}/></div><span className="online-dot">● Online</span></div><span className="eyebrow">YOUR STUDY COMPANION</span><h2>AI Tutor</h2><p>Ask questions, break down tricky topics, or get help planning your revision.</p><div className="chat-window">{chat.slice(-4).map((m,i)=><div key={i} className={'bubble '+m.role}>{m.text}</div>)}</div><form className="chat-form" onSubmit={e=>{e.preventDefault();void sendChat()}}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ask me anything..."/><button aria-label="Send message"><Send size={17}/></button></form><div className="quick-prompts">{['Explain a topic','Quiz me','Make a study plan'].map(q=><button key={q} onClick={()=>setPrompt(q)}>{q}</button>)}</div></article>
    <article className="panel calendar-panel"><div className="panel-head"><div><span className="eyebrow">STAY ON TRACK</span><h2>This week</h2></div><CalendarDays size={19} className="muted"/></div><div className="week-row">{['M','T','W','T','F','S','S'].map((d,i)=><div className={i===new Date().getDay()-1?'day today':'day'} key={i}><small>{d}</small><strong>{i+1+((new Date().getDate()-1)%7)}</strong><span>{i<3?'•':''}</span></div>)}</div><div className="calendar-note"><span className="note-dot"/> Keep a little time for revision today.</div></article>
    <article className="panel roadmap"><div className="panel-head"><div><span className="eyebrow">YOUR NEXT STEP</span><h2>Learning roadmap</h2></div><Layers size={18} className="muted"/></div><div className="road-step"><span className="step-num">01</span><div><strong>Choose your curriculum</strong><small>Personalize your subjects</small></div><ChevronRight size={16}/></div><div className="road-step"><span className="step-num">02</span><div><strong>Take a quick skill check</strong><small>Find your starting point</small></div><ChevronRight size={16}/></div></article></aside></section>
    <footer>© 2026 EduRealm <span>Learn at your own pace. Grow every day.</span></footer></main>
  </div>;
}
