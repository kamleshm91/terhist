
# Terminal History for VS Code

A powerful VS Code extension that automatically tracks and manages all your terminal commands with a beautiful tree view interface.

## ✨ Features

* **🔄 Automatic Command Tracking** - Captures every command you type in VS Code terminals
* **📜 Shell History Import** - Loads your existing shell history (Bash, Zsh, PowerShell)
* **💾 Persistent Storage** - All commands are saved and survive VS Code restarts
* **🎯 Smart Deduplication** - Shows each unique command only once
* **⚡ Quick Actions** - Copy or re-run any command with one click
* **🕐 Timestamps** - See when each command was executed
* **🎨 Beautiful Icons** - Clear visual indicators for all actions
* **🧹 Easy Management** - Clear history or reload from disk anytime

## 📸 Screenshots

### Terminal History View

The extension adds a "Terminal History" panel to your Explorer sidebar showing all your commands with timestamps and quick action buttons.

### Quick Actions

Each command has inline buttons for:

* ▶️ **Run** - Execute the command again
* 📄 **Copy** - Copy to clipboard

## 🚀 Getting Started

### Installation

1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X / Cmd+Shift+X)
3. Search for "Terminal History"
4. Click Install

### Usage

**Automatic Tracking:**

* Simply use VS Code's integrated terminal normally
* Every command you type is automatically captured
* View your command history in the Explorer sidebar under "Terminal History"

**Quick Actions:**

* Click the **play icon** (▶️) to re-run a command
* Click the **copy icon** (📄) to copy a command to clipboard
* Right-click any command for additional options

**Manual Commands:**

* Click the **+** icon to manually add and execute a command
* Click the **refresh** icon to reload shell history from disk
* Click the **trash** icon to clear all history

## 📋 Commands

Access these commands via Command Palette (Ctrl+Shift+P / Cmd+Shift+P):

| Command                            | Description                              |
| ---------------------------------- | ---------------------------------------- |
| `Add Command to History`         | Manually add and execute a command       |
| `Copy Command`                   | Copy selected command to clipboard       |
| `Run Command`                    | Execute selected command in terminal     |
| `Refresh History`                | Reload history from VS Code and shell    |
| `Clear History`                  | Delete all saved commands                |
| `Reload Shell History from Disk` | Import commands from shell history files |

## 🔧 How It Works

### Automatic Capture

The extension uses VS Code's Shell Integration API to automatically detect when you execute commands in the integrated terminal.

### Shell History Import

On activation, the extension imports your existing shell history from:

* **Bash** : `~/.bash_history`
* **Zsh** : `~/.zsh_history`
* **PowerShell** : `~/AppData/Roaming/Microsoft/Windows/PowerShell/PSReadLine/ConsoleHost_history.txt`

### Storage

All commands are stored in VS Code's global storage directory and persist across sessions.

## 🎯 Use Cases

* **Repeat Complex Commands** - Quickly re-run lengthy commands without retyping
* **Command Reference** - Keep a searchable history of your workflow
* **Team Collaboration** - Share command sequences with teammates
* **Learning & Documentation** - Track commands you use while learning new tools
* **Troubleshooting** - Review command history when debugging issues

## ⚙️ Configuration

Currently, the extension works out of the box with no configuration needed. Future versions may add customization options.

## 🐛 Known Limitations

* Only captures commands from VS Code's integrated terminal
* External terminal applications are not tracked
* Some shell configurations may require Shell Integration to be enabled

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Setup

1. Clone the repository
2. Run `npm install` to install dependencies
3. Run `npm run compile` to build the extension
4. Press F5 to open Extension Development Host
5. Test your changes

### Building VSIX

```bash
npm install -g @vscode/vsce
vsce package
```

## 📝 Changelog

### Version 0.0.2

* ✨ Added automatic command capture
* 📜 Import existing shell history
* 🎯 Smart deduplication of commands
* 🔄 Auto-refresh on terminal close

### Version 0.0.1

* 🎉 Initial release
* 📋 Manual command tracking
* 💾 Persistent storage
* ⚡ Copy and run actions

## 📄 License

This extension is licensed under the [MIT License](https://claude.ai/chat/LICENSE).

## 💬 Feedback & Support

* 🐛  **Bug Reports** : [Open an issue](https://github.com/kamleshmundel/terhist/issues)
* 💡  **Feature Requests** : [Open an issue](https://github.com/kamleshmundel/terhist/issues)
* ⭐  **Rate & Review** : [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=kamleshmundel.terhist)

## 🙏 Acknowledgments

Built with ❤️ using:

* [VS Code Extension API](https://code.visualstudio.com/api)
* [TypeScript](https://www.typescriptlang.org/)

---

**Enjoy tracking your terminal commands!** 🚀

If you find this extension helpful, please consider giving it a ⭐ star on GitHub and a rating on the VS Code Marketplace!
