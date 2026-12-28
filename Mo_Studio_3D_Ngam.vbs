Set WshShell = CreateObject("WScript.Shell")
strDir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = strDir
WshShell.Run """d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe"" -u """ & strDir & "\server.py"" --port 8790 --open", 0, False
