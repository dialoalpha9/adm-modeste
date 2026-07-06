import re

with open('src/components/CommandCenter.tsx', 'r') as f:
    content = f.read()

new_layout = r'''<div className="bg-slate-950 text-slate-100 min-h-screen flex font-sans relative overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 print:hidden overflow-y-auto">
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          {getADMLogo("w-10 h-10 shrink-0")}
          <div>
            <h1 className="text-sm font-black text-white tracking-tight">ADM Admin</h1>
            <p className="text-[9px] font-mono text-emerald-400 uppercase">{role === 'administrator' ? 'Super Administrateur' : 'Superviseur'}</p>
          </div>
        </div>
        
        <div className="p-4 space-y-6 flex-1">
          <div className="space-y-1">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">Tableaux de Bord</h2>
            <button onClick={() => setActiveTab('stats')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'stats' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Activity size={16} /> Statistiques</button>
            <button onClick={() => setActiveTab('validation')} className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'validation' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <div className="flex items-center gap-3"><ShieldCheck size={16} /> Habitants / Dossiers</div>
              {countPending > 0 && <span className="bg-orange-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">{countPending}</span>}
            </button>
            <button onClick={() => setActiveTab('map')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'map' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Map size={16} /> Quartiers / Ménages</button>
            <button onClick={() => setActiveTab('agents')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'agents' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Users size={16} /> Suivi des Agents</button>
          </div>

          <div className="space-y-1">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">Communications</h2>
            <button onClick={() => setActiveTab('sms')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'sms' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><MessageSquare size={16} /> Module SMS</button>
            <button onClick={() => setActiveTab('email')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'email' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Mail size={16} /> Module Emails</button>
            <button onClick={() => setActiveTab('alerts')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'alerts' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Bell size={16} /> Notifications</button>
          </div>

          <div className="space-y-1">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">Outils</h2>
            <button onClick={() => setActiveTab('exports')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'exports' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><FileDown size={16} /> Export PDF / Excel</button>
            {role === 'administrator' && (
              <>
                <button onClick={() => setActiveTab('users')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'users' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><User size={16} /> Gestion Utilisateurs</button>
                <button onClick={() => setActiveTab('audit')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'audit' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Terminal size={16} /> Paramètres & Audit</button>
              </>
            )}
          </div>
        </div>
        
        <div className="p-4 border-t border-slate-800 space-y-2 shrink-0">
          <div className="text-[10px] text-slate-500 font-mono mb-2">Connecté en tant que: <br/>{profile?.email}</div>
          <button onClick={() => setIsChangePassOpen(true)} className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
            <Lock size={14} className="text-orange-400"/> Sécurité
          </button>
          <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
            <LogOut size={14}/> Déconnexion
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
'''

p1 = content.find('<div className="bg-slate-950 text-slate-100 min-h-screen flex flex-col font-sans relative">')
if p1 == -1:
    print("Could not find start point")
    exit(1)

p2 = content.find("{/* 1. TAB STATS (TABLEAU DE BORD GÉNÉRAL) */}")
if p2 == -1:
    print("Could not find tab stats start")
    exit(1)

content = content[:p1] + new_layout + '\n        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">\n          ' + content[p2:]
content = content.replace('</ChangePasswordModal>\n    </div>', '</ChangePasswordModal>\n        </main>\n      </div>\n    </div>')

with open('src/components/CommandCenter.tsx', 'w') as f:
    f.write(content)
print("Patched CommandCenter.tsx")
