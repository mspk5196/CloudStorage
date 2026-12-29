$ErrorActionPreference = "Stop"
$env:VERSION = "v1.1.10"

# 1. Stage and commit the group sync changes on development
git add .
git commit -m "Removed backend based db schema update commands"

# 2. Push development to BOTH mspk (MSPK-APPS) and origin (mspk5196)
git push origin development
git push mspk development

# # 3. Merge into deploy and push to mspk
# git checkout deploy
# git merge development
# git tag $env:VERSION
# git push mspk deploy $env:VERSION
# git checkout development
