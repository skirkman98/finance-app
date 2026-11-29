-- Personal Finance launcher.
-- Fetches the latest page from GitHub Pages (5 second limit), keeps a cached copy, and opens it in a Chrome app window.
-- If the fetch fails (offline), it opens the last cached copy. First run copies the bundled page into the cache.
set appName to "Personal Finance"
set pageURL to "https://skirkman98.github.io/finance-app/index.html"
set dirPath to (do shell script "echo $HOME") & "/Library/Application Support/" & appName
set cachePath to dirPath & "/index.html"
set tmpPath to dirPath & "/index.html.tmp"
set bundled to POSIX path of (path to resource "index.html")

do shell script "mkdir -p " & quoted form of dirPath
do shell script "[ -f " & quoted form of cachePath & " ] || cp " & quoted form of bundled & " " & quoted form of cachePath
try
	do shell script "curl -fsL --connect-timeout 3 --max-time 5 -o " & quoted form of tmpPath & " " & quoted form of pageURL & " && grep -q 'CORE-START' " & quoted form of tmpPath & " && mv " & quoted form of tmpPath & " " & quoted form of cachePath
on error
	try
		do shell script "rm -f " & quoted form of tmpPath
	end try
end try

set u to "file://" & (do shell script "printf %s " & quoted form of cachePath & " | sed 's/ /%20/g'")
try
	do shell script "open -na 'Google Chrome' --args --app=" & quoted form of u
on error
	do shell script "open " & quoted form of cachePath
end try
