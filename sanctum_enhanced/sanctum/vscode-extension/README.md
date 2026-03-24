# SANCTUM Code Monitor — VS Code Extension

Real-time AI code analysis powered by your local SANCTUM backend.

## Install

### Option A — Install from VSIX (easiest)
```
1. Open VS Code
2. Ctrl+Shift+P → "Install from VSIX"
3. Select sanctum-code-monitor-1.0.0.vsix
```

### Option B — Load as Development Extension
```bash
cd sanctum/vscode-extension
npm install
# Press F5 in VS Code to launch Extension Development Host
```

### Option C — Copy to extensions folder
```
Windows: copy folder to %USERPROFILE%\.vscode\extensions\sanctum-code-monitor
Mac/Linux: copy to ~/.vscode/extensions/sanctum-code-monitor
Restart VS Code
```

## Usage

1. Start SANCTUM backend: `java -jar sanctum-backend-1.0.0.jar`
2. Open VS Code → bottom status bar shows `$(shield) SANCTUM`
3. Start typing — AI analyzes automatically
4. Red underlines = errors, yellow = warnings
5. Click status bar to see all issues

## Commands (Ctrl+Shift+P)
- `SANCTUM: Connect` — manual connect
- `SANCTUM: Analyze Now` — analyze current file immediately  
- `SANCTUM: Toggle Auto-Analyze` — pause/resume live analysis
