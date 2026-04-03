$ErrorActionPreference = 'Stop'
$base = 'http://localhost:3000'

function Get-ErrorResponse {
  param([System.Management.Automation.ErrorRecord]$ErrorRecord)
  $resp = $ErrorRecord.Exception.Response
  $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
  [pscustomobject]@{
    StatusCode = $resp.StatusCode.value__
    Body = $reader.ReadToEnd()
  }
}

function Invoke-GetJson {
  param([string]$Uri, [hashtable]$Headers)
  Invoke-RestMethod -Uri $Uri -Method Get -Headers $Headers
}

function Invoke-PostJson {
  param([string]$Uri, [object]$Body, [hashtable]$Headers)
  Invoke-RestMethod -Uri $Uri -Method Post -Headers $Headers -ContentType 'application/json' -Body ($Body | ConvertTo-Json -Depth 10)
}

function Invoke-PutJson {
  param([string]$Uri, [object]$Body, [hashtable]$Headers)
  Invoke-RestMethod -Uri $Uri -Method Put -Headers $Headers -ContentType 'application/json' -Body ($Body | ConvertTo-Json -Depth 10)
}

function Invoke-DeleteJson {
  param([string]$Uri, [hashtable]$Headers)
  Invoke-RestMethod -Uri $Uri -Method Delete -Headers $Headers
}

$adminLogin = Invoke-PostJson "$base/api/auth/login" @{ email='admin@finance.com'; password='admin123' } @{}
$adminHeaders = @{ Authorization = "Bearer $($adminLogin.token)" }

try { Invoke-PostJson "$base/api/auth/register" @{ name='Viewer User'; email='viewer@test.com'; password='pass123'; role='viewer' } @{} | Out-Null } catch {}
$viewerLogin = Invoke-PostJson "$base/api/auth/login" @{ email='viewer@test.com'; password='pass123' } @{}
$viewerHeaders = @{ Authorization = "Bearer $($viewerLogin.token)" }

$bobLogin = Invoke-PostJson "$base/api/auth/login" @{ email='bob@test.com'; password='pass123' } @{}
$bobHeaders = @{ Authorization = "Bearer $($bobLogin.token)" }

Write-Host 'Test 1 — Get all transactions'
$r1 = Invoke-GetJson "$base/api/transactions" $adminHeaders
$r1 | ConvertTo-Json -Depth 10

Write-Host 'Test 2 — Filter by type'
$r2 = Invoke-GetJson "$base/api/transactions?type=income" $adminHeaders
$r2.transactions | Select-Object -ExpandProperty type | Sort-Object -Unique | ConvertTo-Json -Compress

Write-Host 'Test 3 — Filter by date range'
$r3 = Invoke-GetJson "$base/api/transactions?from=2026-02-01&to=2026-02-28" $adminHeaders
$r3.transactions | Select-Object -ExpandProperty date | ConvertTo-Json -Compress

Write-Host 'Test 4 — Filter by category'
$r4 = Invoke-GetJson "$base/api/transactions?category=food" $adminHeaders
$r4.transactions | Select-Object -ExpandProperty category | ConvertTo-Json -Compress

Write-Host 'Test 5a — Pagination page 1'
$r5a = Invoke-GetJson "$base/api/transactions?page=1&limit=3" $adminHeaders
$r5a | ConvertTo-Json -Depth 10
Write-Host 'Test 5b — Pagination page 2'
$r5b = Invoke-GetJson "$base/api/transactions?page=2&limit=3" $adminHeaders
$r5b.transactions | Select-Object id,type,amount,date | ConvertTo-Json -Depth 10

Write-Host 'Test 6 — Create transaction'
$r6 = Invoke-PostJson "$base/api/transactions" @{ type='expense'; amount=99.99; category='Subscriptions'; date='2026-04-01'; description='Netflix and Spotify' } $adminHeaders
$r6 | ConvertTo-Json -Depth 10
$newId = $r6.transaction.id

Write-Host 'Test 7 — Update transaction'
$r7 = Invoke-PutJson "$base/api/transactions/$newId" @{ amount=120.00; description='Updated amount' } $adminHeaders
$r7 | ConvertTo-Json -Depth 10

Write-Host 'Test 8 — Soft delete and confirm 404'
$r8 = Invoke-DeleteJson "$base/api/transactions/$newId" $adminHeaders
$r8 | ConvertTo-Json -Depth 10
try {
  Invoke-GetJson "$base/api/transactions/$newId" $adminHeaders
} catch {
  Get-ErrorResponse $_ | ConvertTo-Json -Depth 10
}

Write-Host 'Test 9 — Analyst sees own transactions'
$r9 = Invoke-GetJson "$base/api/transactions" $bobHeaders
$r9 | ConvertTo-Json -Depth 10

Write-Host 'Test 10 — Viewer denied'
try {
  Invoke-GetJson "$base/api/transactions" $viewerHeaders
} catch {
  Get-ErrorResponse $_ | ConvertTo-Json -Depth 10
}

Write-Host 'Test 11 — Validation error'
try {
  Invoke-PostJson "$base/api/transactions" @{ type='invalid'; amount=-50 } $adminHeaders
} catch {
  Get-ErrorResponse $_ | ConvertTo-Json -Depth 10
}
