import glob

files = glob.glob('src/**/*.tsx', recursive=True) + glob.glob('src/**/*.ts', recursive=True)

import_to_add = "import { doc, setDoc } from 'firebase/firestore';\nimport { db } from '../firebase';\n"
import_to_add_app = "import { doc, setDoc } from 'firebase/firestore';\n"

for file in files:
    with open(file, 'r') as f:
        content = f.read()
    
    if "localStorage.setItem('adm_citizens_v2'" in content:
        # We need to add the helper if not exist
        if "setDoc(" not in content:
            content = content.replace("import React", import_to_add + "import React")
        
        replacement = r'''localStorage.setItem('adm_citizens_v2', JSON.stringify(\1));
    // Push to Firestore
    \1.forEach((cit: any) => {
      setDoc(doc(db, 'citizens', cit.id), cit, { merge: true }).catch(console.error);
    });'''
        import re
        content = re.sub(r"localStorage.setItem\('adm_citizens_v2',\s*JSON.stringify\(([^)]+)\)\);", replacement, content)
        
        with open(file, 'w') as f:
            f.write(content)
        print(f"Updated {file}")

