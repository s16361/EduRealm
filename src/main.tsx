import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css';

class AppErrorBoundary extends React.Component<{children:React.ReactNode},{error:string|null}> {
  state={error:null as string|null};
  static getDerivedStateFromError(error:unknown){return {error:error instanceof Error?error.message:'An unexpected error occurred.'};}
  componentDidCatch(error:unknown){console.error('EduRealm render error:',error);}
  render(){if(this.state.error)return <main className="auth-screen"><section className="auth-card"><div className="auth-brand">EduRealm</div><h1>We hit a loading error.</h1><p>The page failed while opening instead of showing a blank screen.</p><pre style={{whiteSpace:'pre-wrap',fontSize:12,color:'#a64b55'}}>{this.state.error}</pre><button className="primary-btn" onClick={()=>location.reload()}>Reload EduRealm</button></section></main>;return this.props.children;}
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><AppErrorBoundary><App /></AppErrorBoundary></React.StrictMode>);
