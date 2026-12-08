# Rosemary only: one turn of the Dispatch link. NOT scheduled: registering it waits for the user's yes.
#   1. fetch the phone's requests (git pull of the private data repo)
#   2. hand new ones to the planner (dispatch-bridge; a dry run unless -Apply)
#   3. write the queue's state into the data repo's dispatch.json and, with -Push, commit and push it
# One line per run goes into data\cycle.log. data\bridge.off stops step 2.
param([switch]$Apply, [switch]$Push)
$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
$lib = Split-Path $PSScriptRoot -Parent
$repo = 'E:\Claude\Personal\Library-data'
$log = Join-Path $lib 'data\cycle.log'
$say = @()
$pull = & git -C $repo pull --ff-only 2>&1 | Out-String
$say += "pull $LASTEXITCODE"
$bridgeArgs = @((Join-Path $lib 'tools\dispatch-bridge.mjs'))
if ($Apply) { $bridgeArgs += '--apply' }
$bridge = & node @bridgeArgs 2>&1 | Out-String
$say += "bridge $LASTEXITCODE ($(($bridge -split "`n" | Where-Object { $_ -match '^(run|would run)' }).Count) steps)"
& node (Join-Path $lib 'tools\make-dispatch.mjs') --repo | Out-Null
$say += "copy $LASTEXITCODE"
if ($Push) {
	& git -C $repo add dispatch.json | Out-Null
	& git -C $repo diff --cached --quiet
	if ($LASTEXITCODE -ne 0) {
		& git -C $repo commit -q -m "dispatch: copy from Rosemary" | Out-Null
		$p = & git -C $repo push -q 2>&1 | Out-String
		$say += "push $LASTEXITCODE"
	} else { $say += 'push skipped (no change)' }
}
Add-Content -Path $log -Value ('{0}  {1}  {2}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm'), ($(if ($Apply) { 'apply' } else { 'dry' })), ($say -join ', ')) -Encoding utf8
$bridge
