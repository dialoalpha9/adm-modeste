with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace all lowercase roles with proper capitalized French ones
content = content.replace("role === 'administrator'", "role === 'Administrateur'")
content = content.replace("role === 'supervisor'", "role === 'Superviseur'")
content = content.replace("role === 'agent'", "role === 'Agent'")
content = content.replace("role === 'citizen'", "role === 'Citoyen'")

content = content.replace("case 'administrator':", "case 'Administrateur':")
content = content.replace("case 'supervisor':", "case 'Superviseur':")
content = content.replace("case 'agent':", "case 'Agent':")
content = content.replace("case 'citizen':", "case 'Citoyen':")

with open('src/App.tsx', 'w') as f:
    f.write(content)

with open('src/components/CommandCenter.tsx', 'r') as f:
    content = f.read()
content = content.replace("role === 'administrator'", "role === 'Administrateur'")
content = content.replace("role === 'supervisor'", "role === 'Superviseur'")
with open('src/components/CommandCenter.tsx', 'w') as f:
    f.write(content)
print("Fixed roles")
