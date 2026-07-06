import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add imports for firestore
imports = "import { collection, onSnapshot, doc, setDoc } from 'firebase/firestore';\nimport { db } from './firebase';\n"
content = content.replace("import { AuthProvider", imports + "import { AuthProvider")

# Rewrite the useEffect for `citizens`
new_effect = r'''
  useEffect(() => {
    // Écoute en temps réel de Firestore pour les citoyens
    const unsubscribeCitizens = onSnapshot(collection(db, 'citizens'), (snapshot) => {
      const cits = snapshot.docs.map(doc => doc.data() as CitizenRecord);
      setCitizens(cits);
    }, (error) => {
      console.error("Erreur de synchronisation Firestore:", error);
    });

    // Sync logs - On peut garder ça en local ou les passer en Firestore aussi, mais le focus est sur les citoyens.
    const savedLogs = localStorage.getItem('adm_synclogs_v2');
    if (savedLogs) {
      setSyncLogs(JSON.parse(savedLogs));
    } else {
      const initialLog: SyncLog = {
'''
content = content.replace(r'''  useEffect(() => {
    // Citizens
    const savedCitizens = localStorage.getItem('adm_citizens_v2');
    if (savedCitizens) {
      setCitizens(JSON.parse(savedCitizens));
    } else {
      setCitizens(initialDemoCitizens);
      localStorage.setItem('adm_citizens_v2', JSON.stringify(initialDemoCitizens));
    }

    // Sync logs
    const savedLogs = localStorage.getItem('adm_synclogs_v2');
    if (savedLogs) {
      setSyncLogs(JSON.parse(savedLogs));
    } else {
      const initialLog: SyncLog = {''', new_effect)

with open('src/App.tsx', 'w') as f:
    f.write(content)
print("Added Firestore sync")
