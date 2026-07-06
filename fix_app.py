with open('src/App.tsx', 'r') as f:
    content = f.read()

# I will find the RoleRouter definition and replace `if (isInactive) {` with `if (profile?.status === 'Inactif') {`
router_start = content.find("function RoleRouter()")
if router_start != -1:
    content = content[:router_start] + content[router_start:].replace("if (isInactive) {", "if (profile?.status === 'Inactif') {", 1)

with open('src/App.tsx', 'w') as f:
    f.write(content)
print("Fixed App.tsx")
