$files = @(
    "BACKEND_FIX_REPORT.md",
    "CHANGES_SUMMARY.txt",
    "DEBUGGING_GUIDE.md",
    "FIX_SUMMARY.md",
    "README_FIXES.md",
    "SYSTEM_STATUS.md",
    "TEST_CHECKLIST.md",
    "health-check.sh",
    "read_log.py",
    "replace_page.py",
    "test-api-listings.php",
    "test-listings-direct.php",
    "test-listings-query.php",
    "test-project-query.php",
    "_fulltest.php",
    "_test.php"
)

$basePath = "c:\Users\4MB\Herd\real-estate-managment"
$deleted = 0

foreach ($file in $files) {
    $fullPath = Join-Path $basePath $file
    if (Test-Path $fullPath) {
        Remove-Item -Force $fullPath
        $deleted++
        Write-Host "Deleted: $file"
    } else {
        Write-Host "Not found: $file"
    }
}

Write-Host "`nTotal deleted: $deleted files"
