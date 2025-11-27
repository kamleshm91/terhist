// extension.ts
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

// Tree item class for terminal commands
class TerminalCommandItem extends vscode.TreeItem {
    constructor(
        public readonly commandText: string,
        public readonly timestamp: number,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(commandText, collapsibleState);
        this.tooltip = `${commandText}\nExecuted: ${new Date(timestamp).toLocaleString()}`;
        this.contextValue = 'terminalCommand';
        this.iconPath = new vscode.ThemeIcon('terminal');
        this.description = new Date(timestamp).toLocaleTimeString();
    }
}

// Data provider for the tree view
class TerminalHistoryProvider implements vscode.TreeDataProvider<TerminalCommandItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<TerminalCommandItem | undefined | null> = 
        new vscode.EventEmitter<TerminalCommandItem | undefined | null>();
    readonly onDidChangeTreeData: vscode.Event<TerminalCommandItem | undefined | null> = 
        this._onDidChangeTreeData.event;

    private history: Array<{command: string, timestamp: number}> = [];
    private storagePath: string;

    constructor(context: vscode.ExtensionContext) {
        this.storagePath = path.join(context.globalStorageUri.fsPath, 'terminal-history.json');
        this.loadHistory();
        this.loadShellHistory();
    }

    refresh(): void {
        this._onDidChangeTreeData.fire(undefined);
    }

    getTreeItem(element: TerminalCommandItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: TerminalCommandItem): Thenable<TerminalCommandItem[]> {
        if (!element) {
            // Return all commands in reverse order (newest first)
            const uniqueCommands = this.getUniqueCommands();
            return Promise.resolve(
                uniqueCommands.slice().reverse().map(item => 
                    new TerminalCommandItem(
                        item.command,
                        item.timestamp,
                        vscode.TreeItemCollapsibleState.None
                    )
                )
            );
        }
        return Promise.resolve([]);
    }

    private getUniqueCommands(): Array<{command: string, timestamp: number}> {
        const seen = new Set<string>();
        const unique: Array<{command: string, timestamp: number}> = [];
        
        // Iterate in reverse to keep the most recent occurrence
        for (let i = this.history.length - 1; i >= 0; i--) {
            const cmd = this.history[i].command.trim();
            if (cmd && !seen.has(cmd)) {
                seen.add(cmd);
                unique.unshift(this.history[i]);
            }
        }
        
        return unique;
    }

    addCommand(command: string): void {
        const trimmedCommand = command.trim();
        if (!trimmedCommand) return;
        
        const timestamp = Date.now();
        this.history.push({ command: trimmedCommand, timestamp });
        this.saveHistory();
        this.refresh();
    }

    clearHistory(): void {
        this.history = [];
        this.saveHistory();
        this.refresh();
    }

    reloadShellHistory(): void {
        this.loadShellHistory();
        this.refresh();
    }

    private loadShellHistory(): void {
        try {
            const homeDir = os.homedir();
            const historyFiles = [
                path.join(homeDir, '.bash_history'),
                path.join(homeDir, '.zsh_history'),
                path.join(homeDir, '.history'),
                path.join(homeDir, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'PowerShell', 'PSReadLine', 'ConsoleHost_history.txt'),
            ];

            let commands: string[] = [];

            for (const histFile of historyFiles) {
                if (fs.existsSync(histFile)) {
                    const content = fs.readFileSync(histFile, 'utf8');
                    const lines = content.split('\n');
                    
                    // Parse different history formats
                    for (const line of lines) {
                        let cmd = line.trim();
                        
                        // Handle zsh extended history format: : timestamp:0;command
                        if (cmd.startsWith(':')) {
                            const parts = cmd.split(';');
                            if (parts.length > 1) {
                                cmd = parts.slice(1).join(';').trim();
                            }
                        }
                        
                        if (cmd && !cmd.startsWith('#')) {
                            commands.push(cmd);
                        }
                    }
                }
            }

            // Add shell history commands with timestamps
            const now = Date.now();
            const existingCommands = new Set(this.history.map(h => h.command));
            
            commands.forEach((cmd, index) => {
                if (!existingCommands.has(cmd)) {
                    // Use index to create pseudo-timestamps (older commands have older timestamps)
                    const timestamp = now - (commands.length - index) * 1000;
                    this.history.push({ command: cmd, timestamp });
                }
            });

            this.saveHistory();
        } catch (error) {
            console.error('Failed to load shell history:', error);
        }
    }

    private loadHistory(): void {
        try {
            if (fs.existsSync(this.storagePath)) {
                const data = fs.readFileSync(this.storagePath, 'utf8');
                this.history = JSON.parse(data);
            }
        } catch (error) {
            console.error('Failed to load history:', error);
            this.history = [];
        }
    }

    private saveHistory(): void {
        try {
            const dir = path.dirname(this.storagePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(this.storagePath, JSON.stringify(this.history, null, 2));
        } catch (error) {
            console.error('Failed to save history:', error);
        }
    }

    getCommand(item: TerminalCommandItem): string {
        return item.commandText;
    }
}

// Extension activation
export function activate(context: vscode.ExtensionContext) {
    console.log('Terminal History extension is now active!');
    
    const historyProvider = new TerminalHistoryProvider(context);
    
    // Register tree view
    const treeView = vscode.window.createTreeView('terminalHistory', {
        treeDataProvider: historyProvider,
        showCollapseAll: false
    });

    // Auto-capture terminal input using shell integration
    context.subscriptions.push(
        vscode.window.onDidStartTerminalShellExecution(async (e) => {
            const execution = e.execution;
            const commandLine = execution.commandLine;
            
            if (commandLine && typeof commandLine === 'object' && 'value' in commandLine) {
                const command = commandLine.value;
                if (command && command.trim()) {
                    historyProvider.addCommand(command.trim());
                }
            }
        })
    );

    // Also watch for terminal close to reload shell history
    context.subscriptions.push(
        vscode.window.onDidCloseTerminal(() => {
            // Small delay to let shell write history
            setTimeout(() => {
                historyProvider.reloadShellHistory();
            }, 500);
        })
    );

    // Register command to manually add command
    context.subscriptions.push(
        vscode.commands.registerCommand('terminalHistory.captureCommand', async () => {
            const command = await vscode.window.showInputBox({
                prompt: 'Enter command to track',
                placeHolder: 'e.g., npm install'
            });
            
            if (command) {
                historyProvider.addCommand(command);
                const terminal = vscode.window.activeTerminal || vscode.window.createTerminal();
                terminal.show();
                terminal.sendText(command);
            }
        })
    );

    // Copy command
    context.subscriptions.push(
        vscode.commands.registerCommand('terminalHistory.copyCommand', (item: TerminalCommandItem) => {
            const command = historyProvider.getCommand(item);
            vscode.env.clipboard.writeText(command);
            vscode.window.showInformationMessage(`Copied: ${command}`);
        })
    );

    // Run command
    context.subscriptions.push(
        vscode.commands.registerCommand('terminalHistory.runCommand', (item: TerminalCommandItem) => {
            const command = historyProvider.getCommand(item);
            const terminal = vscode.window.activeTerminal || vscode.window.createTerminal();
            terminal.show();
            terminal.sendText(command);
            vscode.window.showInformationMessage(`Running: ${command}`);
        })
    );

    // Clear history
    context.subscriptions.push(
        vscode.commands.registerCommand('terminalHistory.clearHistory', () => {
            vscode.window.showWarningMessage(
                'Are you sure you want to clear all terminal history?',
                'Yes', 'No'
            ).then(answer => {
                if (answer === 'Yes') {
                    historyProvider.clearHistory();
                    vscode.window.showInformationMessage('Terminal history cleared');
                }
            });
        })
    );

    // Refresh view
    context.subscriptions.push(
        vscode.commands.registerCommand('terminalHistory.refresh', () => {
            historyProvider.reloadShellHistory();
            vscode.window.showInformationMessage('Terminal history refreshed');
        })
    );

    // Reload shell history command
    context.subscriptions.push(
        vscode.commands.registerCommand('terminalHistory.reloadShellHistory', () => {
            historyProvider.reloadShellHistory();
            vscode.window.showInformationMessage('Shell history reloaded from disk');
        })
    );

    context.subscriptions.push(treeView);
}

export function deactivate() {}


// ============================================
// package.json - Update with this configuration
// ============================================
/*
{
  "name": "terhist",
  "publisher": "kamleshmundel",
  "displayName": "Terminal History",
  "description": "Automatically track all terminal commands",
  "version": "0.0.2",
  "engines": {
    "vscode": "^1.106.0"
  },
  "categories": [
    "Other"
  ],
  "activationEvents": ["onStartupFinished"],
  "main": "./dist/extension.js",
  "contributes": {
    "views": {
      "explorer": [
        {
          "id": "terminalHistory",
          "name": "Terminal History",
          "icon": "$(terminal)",
          "contextualTitle": "Terminal Command History"
        }
      ]
    },
    "commands": [
      {
        "command": "terminalHistory.captureCommand",
        "title": "Add Command to History",
        "icon": "$(add)"
      },
      {
        "command": "terminalHistory.copyCommand",
        "title": "Copy Command",
        "icon": "$(copy)"
      },
      {
        "command": "terminalHistory.runCommand",
        "title": "Run Command",
        "icon": "$(play)"
      },
      {
        "command": "terminalHistory.clearHistory",
        "title": "Clear History",
        "icon": "$(trash)"
      },
      {
        "command": "terminalHistory.refresh",
        "title": "Refresh History",
        "icon": "$(refresh)"
      },
      {
        "command": "terminalHistory.reloadShellHistory",
        "title": "Reload Shell History from Disk",
        "icon": "$(sync)"
      }
    ],
    "menus": {
      "view/title": [
        {
          "command": "terminalHistory.captureCommand",
          "when": "view == terminalHistory",
          "group": "navigation@1"
        },
        {
          "command": "terminalHistory.refresh",
          "when": "view == terminalHistory",
          "group": "navigation@2"
        },
        {
          "command": "terminalHistory.clearHistory",
          "when": "view == terminalHistory",
          "group": "navigation@3"
        }
      ],
      "view/item/context": [
        {
          "command": "terminalHistory.runCommand",
          "when": "view == terminalHistory && viewItem == terminalCommand",
          "group": "inline@1"
        },
        {
          "command": "terminalHistory.copyCommand",
          "when": "view == terminalHistory && viewItem == terminalCommand",
          "group": "inline@2"
        },
        {
          "command": "terminalHistory.runCommand",
          "when": "view == terminalHistory && viewItem == terminalCommand",
          "group": "1_actions@1"
        },
        {
          "command": "terminalHistory.copyCommand",
          "when": "view == terminalHistory && viewItem == terminalCommand",
          "group": "1_actions@2"
        }
      ]
    }
  },
  "scripts": {
    "vscode:prepublish": "npm run package",
    "compile": "npm run check-types && npm run lint && node esbuild.js",
    "watch": "npm-run-all -p watch:*",
    "watch:esbuild": "node esbuild.js --watch",
    "watch:tsc": "tsc --noEmit --watch --project tsconfig.json",
    "package": "npm run check-types && npm run lint && node esbuild.js --production",
    "compile-tests": "tsc -p . --outDir out",
    "watch-tests": "tsc -p . -w --outDir out",
    "pretest": "npm run compile-tests && npm run compile && npm run lint",
    "check-types": "tsc --noEmit",
    "lint": "eslint src",
    "test": "vscode-test"
  },
  "devDependencies": {
    "@types/vscode": "^1.106.1",
    "@types/mocha": "^10.0.10",
    "@types/node": "22.x",
    "typescript-eslint": "^8.46.3",
    "eslint": "^9.39.1",
    "esbuild": "^0.27.0",
    "npm-run-all": "^4.1.5",
    "typescript": "^5.9.3",
    "@vscode/test-cli": "^0.0.12",
    "@vscode/test-electron": "^2.5.2"
  }
}
*/