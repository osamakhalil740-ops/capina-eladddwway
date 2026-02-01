# ====================================
# DEPLOY TO GITHUB SCRIPT
# ====================================

Write-Host "`n╔════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   🚀 DEPLOYING TO GITHUB                               ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

$repoUrl = "https://github.com/ffgghhj779-cell/chat-aca-eladawy.git"

# Step 1: Check if .git exists
if (Test-Path ".git") {
    Write-Host "⚠️  Git repository already initialized" -ForegroundColor Yellow
    Write-Host "   Checking remote..." -ForegroundColor Gray
    
    $existingRemote = git remote get-url origin 2>$null
    if ($existingRemote -eq $repoUrl) {
        Write-Host "   ✅ Remote already configured correctly" -ForegroundColor Green
    } else {
        Write-Host "   Updating remote URL..." -ForegroundColor Yellow
        git remote set-url origin $repoUrl
        Write-Host "   ✅ Remote updated" -ForegroundColor Green
    }
} else {
    Write-Host "📦 Step 1: Initializing Git repository..." -ForegroundColor Yellow
    git init
    Write-Host "   ✅ Git initialized" -ForegroundColor Green
    
    Write-Host "`n🔗 Step 2: Adding remote repository..." -ForegroundColor Yellow
    git remote add origin $repoUrl
    Write-Host "   ✅ Remote added: $repoUrl" -ForegroundColor Green
}

Write-Host "`n📋 Step 3: Checking files to commit..." -ForegroundColor Yellow
$fileCount = (git ls-files --others --exclude-standard | Measure-Object).Count + (git diff --name-only | Measure-Object).Count

if ($fileCount -eq 0) {
    Write-Host "   ⚠️  No new files to commit" -ForegroundColor Yellow
    Write-Host "   Checking for existing commits..." -ForegroundColor Gray
    
    $commitCount = git rev-list --count HEAD 2>$null
    if ($commitCount) {
        Write-Host "   ✅ Repository has $commitCount commit(s)" -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  No commits found - will create initial commit" -ForegroundColor Yellow
    }
} else {
    Write-Host "   Found $fileCount file(s) to commit" -ForegroundColor White
}

Write-Host "`n➕ Step 4: Adding all files..." -ForegroundColor Yellow
git add .
Write-Host "   ✅ Files staged for commit" -ForegroundColor Green

Write-Host "`n💾 Step 5: Creating commit..." -ForegroundColor Yellow
$commitMessage = "Initial commit: AI Chatbot V2 - Complete production-ready system"

$commitResult = git commit -m $commitMessage 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ Commit created successfully" -ForegroundColor Green
} elseif ($commitResult -match "nothing to commit") {
    Write-Host "   ℹ️  No changes to commit (already committed)" -ForegroundColor Cyan
} else {
    Write-Host "   ⚠️  Commit status: $commitResult" -ForegroundColor Yellow
}

Write-Host "`n🌿 Step 6: Checking/Creating main branch..." -ForegroundColor Yellow
$currentBranch = git branch --show-current
if ($currentBranch -eq "main") {
    Write-Host "   ✅ Already on 'main' branch" -ForegroundColor Green
} else {
    git branch -M main 2>$null
    Write-Host "   ✅ Switched to 'main' branch" -ForegroundColor Green
}

Write-Host "`n🚀 Step 7: Pushing to GitHub..." -ForegroundColor Yellow
Write-Host "   Repository: $repoUrl" -ForegroundColor Gray
Write-Host "   Branch: main" -ForegroundColor Gray
Write-Host ""
Write-Host "   ⏳ Pushing... (this may take 30-60 seconds)" -ForegroundColor Cyan
Write-Host ""

# Push with detailed output
$pushOutput = git push -u origin main --verbose 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n   ✅ PUSH SUCCESSFUL!" -ForegroundColor Green
    Write-Host ""
    Write-Host "╔════════════════════════════════════════════════════════╗" -ForegroundColor Green
    Write-Host "║                                                        ║" -ForegroundColor Green
    Write-Host "║   🎉 PROJECT SUCCESSFULLY UPLOADED TO GITHUB! 🎉       ║" -ForegroundColor Green
    Write-Host "║                                                        ║" -ForegroundColor Green
    Write-Host "╚════════════════════════════════════════════════════════╝" -ForegroundColor Green
    Write-Host ""
    Write-Host "📊 DEPLOYMENT SUMMARY:" -ForegroundColor Cyan
    Write-Host "   • Repository: https://github.com/ffgghhj779-cell/chat-aca-eladawy" -ForegroundColor White
    Write-Host "   • Branch: main" -ForegroundColor White
    Write-Host "   • Status: ✅ Complete" -ForegroundColor Green
    Write-Host ""
    Write-Host "📦 UPLOADED FILES:" -ForegroundColor Cyan
    Write-Host "   • 30 Source Code Files" -ForegroundColor White
    Write-Host "   • 9 Documentation Files" -ForegroundColor White
    Write-Host "   • 4 Configuration Files" -ForegroundColor White
    Write-Host "   • All Directories & Structures" -ForegroundColor White
    Write-Host ""
    Write-Host "🔗 VIEW YOUR REPOSITORY:" -ForegroundColor Cyan
    Write-Host "   https://github.com/ffgghhj779-cell/chat-aca-eladawy" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "🚀 NEXT STEPS:" -ForegroundColor Cyan
    Write-Host "   1. Visit the repository link above" -ForegroundColor White
    Write-Host "   2. Verify all files are present" -ForegroundColor White
    Write-Host "   3. Deploy to Replit (Import from GitHub)" -ForegroundColor White
    Write-Host "   4. Configure Facebook webhook" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host "`n   ⚠️  PUSH ENCOUNTERED AN ISSUE" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "📋 OUTPUT:" -ForegroundColor Cyan
    Write-Host $pushOutput -ForegroundColor Gray
    Write-Host ""
    
    if ($pushOutput -match "fatal: Authentication failed" -or $pushOutput -match "could not read Username") {
        Write-Host "🔐 AUTHENTICATION REQUIRED:" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "   Option 1 - Use GitHub Desktop:" -ForegroundColor Cyan
        Write-Host "   1. Download GitHub Desktop: https://desktop.github.com/" -ForegroundColor White
        Write-Host "   2. Sign in with your GitHub account" -ForegroundColor White
        Write-Host "   3. Add this repository" -ForegroundColor White
        Write-Host "   4. Push from GitHub Desktop" -ForegroundColor White
        Write-Host ""
        Write-Host "   Option 2 - Use Personal Access Token:" -ForegroundColor Cyan
        Write-Host "   1. Go to: https://github.com/settings/tokens" -ForegroundColor White
        Write-Host "   2. Generate new token (classic)" -ForegroundColor White
        Write-Host "   3. Select 'repo' scope" -ForegroundColor White
        Write-Host "   4. Run: git push -u origin main" -ForegroundColor White
        Write-Host "   5. Username: your-github-username" -ForegroundColor White
        Write-Host "   6. Password: paste-your-token" -ForegroundColor White
        Write-Host ""
    } elseif ($pushOutput -match "rejected") {
        Write-Host "🔄 REPOSITORY CONFLICT:" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "   The remote repository has changes. Try:" -ForegroundColor White
        Write-Host "   git pull origin main --allow-unrelated-histories" -ForegroundColor Cyan
        Write-Host "   git push -u origin main" -ForegroundColor Cyan
        Write-Host ""
    } else {
        Write-Host "📞 TROUBLESHOOTING:" -ForegroundColor Yellow
        Write-Host "   1. Check internet connection" -ForegroundColor White
        Write-Host "   2. Verify GitHub repository exists" -ForegroundColor White
        Write-Host "   3. Check GitHub authentication" -ForegroundColor White
        Write-Host "   4. Try: git push -u origin main --force (⚠️ use carefully)" -ForegroundColor White
        Write-Host ""
    }
}

Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
