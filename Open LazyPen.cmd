@echo off
rem Opens LazyPen in its own window (no tabs, no address bar).
set "APP=%~dp0LazyPen.html"
set "URL=file:///%APP:\=/%"
start "" msedge --app="%URL%" 2>nul || start "" chrome --app="%URL%" 2>nul || start "" "%APP%"
