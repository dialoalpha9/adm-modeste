import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

imports = r'''import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
'''

new_app = r'''
function RoleRouter() {
  const { user, role, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 font-sans text-slate-400">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-mono uppercase tracking-widest">Chargement de la session ADM...</span>
      </div>
    );
  }

  if (!user) {
    // Si pas connecté, permettre l'accès à /public ou /login
    if (location.pathname === '/public') return <AppContent isPublicPortal={true} />;
    return <LoginScreen onLoginSuccess={() => {}} onAccessPublicPortal={() => {}} />;
  }

  if (profile?.status === 'Inactif') {
    return <AppContent isInactive={true} />;
  }

  // Redirections basées sur les rôles
  if (role === 'administrator' && !location.pathname.startsWith('/admin')) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (role === 'supervisor' && !location.pathname.startsWith('/supervisor')) {
    return <Navigate to="/supervisor/dashboard" replace />;
  }
  if (role === 'agent' && !location.pathname.startsWith('/agent')) {
    return <Navigate to="/agent/dashboard" replace />;
  }
  if (role === 'citizen' && !location.pathname.startsWith('/citizen')) {
    return <Navigate to="/citizen/dashboard" replace />;
  }

  return (
    <Routes>
      <Route path="/admin/dashboard" element={<AppContent />} />
      <Route path="/supervisor/dashboard" element={<AppContent />} />
      <Route path="/agent/dashboard" element={<AppContent />} />
      <Route path="/citizen/dashboard" element={<AppContent />} />
      <Route path="/public" element={<AppContent isPublicPortal={true} />} />
      <Route path="*" element={<Navigate to={`/${role === 'administrator' ? 'admin' : role === 'supervisor' ? 'supervisor' : role === 'agent' ? 'agent' : 'citizen'}/dashboard`} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SmsProvider>
          <RoleRouter />
        </SmsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
'''

content = content.replace("import { AuthProvider, useAuth } from './contexts/AuthContext';", "import { AuthProvider, useAuth } from './contexts/AuthContext';\n" + imports)
# we need to replace the `export default function App() { ... }` at the end
p = content.find("export default function App() {")
if p != -1:
    content = content[:p] + new_app

# we need to modify AppContent to take props
content = content.replace("function AppContent() {", "function AppContent({ isPublicPortal: initialPublic, isInactive }: { isPublicPortal?: boolean, isInactive?: boolean }) {")
# and use initialPublic
content = content.replace("const [isPublicPortal, setIsPublicPortal] = useState(false);", "const [isPublicPortal, setIsPublicPortal] = useState(initialPublic || false);")
# Also the router will handle the "if (!user)" check so we can remove it or keep it
# Just need to make sure we don't return LoginScreen again from AppContent.
content = content.replace("if (!user) {\n    return <LoginScreen onLoginSuccess={refreshProfile} onAccessPublicPortal={() => setIsPublicPortal(true)} />;\n  }", "")

# And inactive check
content = content.replace("if (profile?.status === 'Inactif') {", "if (isInactive) {")

with open('src/App.tsx', 'w') as f:
    f.write(content)
print("Patched App.tsx")
