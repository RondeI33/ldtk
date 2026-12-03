import electron.main.App;
import electron.main.IpcMain;
import js.Node.__dirname;
import js.Node.process;

class ElectronMain {
	static var mainWindow : electron.main.BrowserWindow;

	static var settings : Settings;

	static function main() {
		settings = new Settings();

		// Force best available GPU usage
		if( settings.v.useBestGPU && !App.commandLine.hasSwitch("force_low_power_gpu") )
			App.commandLine.appendSwitch("force_high_performance_gpu");

		App.whenReady().then( (_)->showSplashWindow() );
		App.on('before-quit', function() {
			SmartiveControlServer.stop();
		});

		// Mac
		App.on('window-all-closed', function() {
			mainWindow = null;
			App.quit();
		});
		App.on('activate', ()->{
			if( electron.main.BrowserWindow.getAllWindows().length == 0 )
				showSplashWindow();
		});

		initIpcBindings();
	}


	static function initIpcBindings() {
		// *** invoke/handle *****************************************************

		IpcMain.handle("appReady", function(ev) {
			// Window close button
			mainWindow.on('close', function(ev) {
				if( !dn.js.ElectronUpdater.isIntalling ) {
					ev.preventDefault();
					mainWindow.webContents.send("onWinClose");
				}
			});
			// Window move
			mainWindow.on('move', function(ev) {
				mainWindow.webContents.send("onWinMove");
			});
		});

		IpcMain.handle("smartiveProjectPath", function(ev, projectPath:Null<String>) {
			SmartiveControlServer.setProjectPath(projectPath);
		});

		IpcMain.handle("smartiveControlResponse", function(ev, requestId:Int, status:Int, json:String) {
			SmartiveControlServer.completeRendererRequest(requestId,status,json);
		});


		// Cmd+C/X/V on macOS cannot rely on Cocoa Edit menu roles: the
		// custom app menu intentionally has no scene-stealing edit accelerators.
		// Execute the native browser edit command for the focused renderer.
		IpcMain.handle("smartiveNativeTextClipboard", function(ev, command:String) {
			if( mainWindow==null || ev.sender!=mainWindow.webContents
				|| ev.sender.isDestroyed() || !ev.sender.isFocused() )
				return false;
			switch command {
				case "copy": ev.sender.copy();
				case "cut": ev.sender.cut();
				case "paste": ev.sender.paste();
				case _: return false;
			}
			return true;
		});

		// *** sendSync/on *****************************************************
	}

	static function fileNotFound(file:String) {
		electron.main.Dialog.showErrorBox("File not found", '"$file" was not found in app assets!');
		App.quit();
	}


	static var splash : electron.main.BrowserWindow = null;
	static function showSplashWindow() {
		#if debug

			createMainWindow();

		#else

			splash = new electron.main.BrowserWindow({
				width: 300,
				height: 300,
				alwaysOnTop: true,
				transparent: true,
				frame: false,
			});

			var ver = new dn.Version( MacroTools.getAppVersion() );

			splash
				.loadFile('assets/splash.html', { query:{
					mainVersion : ver.major+"."+ver.minor,
					patchVersion : ver.patch>0 ? "."+ver.patch : "",
				}})
				.then(
					_->createMainWindow(),
					_->fileNotFound("splash.html")
				);

		#end

	}

	static function createMainWindow() {
		// Init window
		mainWindow = new electron.main.BrowserWindow({
			webPreferences: { nodeIntegration:true, contextIsolation:false },
			fullscreenable: true,
			show: false,
			title: "LDTK-Smartive",
			icon: __dirname+"/appIcon.png",
			backgroundColor: '#1e2229'
		});
		mainWindow.once("ready-to-show", ev->{
			mainWindow.webContents.setZoomFactor( settings.getAppZoomFactor() );
			if( settings.v.startFullScreen )
				dn.js.ElectronTools.setFullScreen(true);
			mainWindow.webContents.send("settingsApplied");
		});
		dn.js.ElectronTools.initMain(mainWindow);

		// Window menu. Keeping Cmd/Ctrl+R as Electron window reload also prevents
		// the renderer's old custom-command binding from consuming it.
		enableAppMenu();

		// One process-local loopback server; port 0 allows multiple editor instances.
		SmartiveControlServer.start(mainWindow);

		// Load app page
		var p = mainWindow.loadFile('assets/app.html');
		#if debug
			// Show immediately
			mainWindow.maximize();
			p.then( (_)->{}, (_)->fileNotFound("app.html") );
		#else
			// Wait for loading before showing up
			p.then( (_)->{
				mainWindow.show();
				mainWindow.maximize();
				splash.destroy();
			}, (_)->{
				splash.destroy();
				fileNotFound("app.html");
			});
		#end

		// Destroy
		mainWindow.on('closed', function() {
			mainWindow = null;
		});

		// Misc bindings
		dn.js.ElectronDialogs.initMain(mainWindow);
		dn.js.ElectronUpdater.initMain(mainWindow);
	}


	static function enableAppMenu() {
		var fileSubmenu : Array<Dynamic> = [];
		fileSubmenu.push(cast {
			label: "Reload project from disk",
			accelerator: "CmdOrCtrl+Shift+R",
			click: function() {
				if( mainWindow!=null )
					mainWindow.webContents.send("smartiveManualReload");
			},
		});
		fileSubmenu.push(cast { type:"separator" });
		fileSubmenu.push(cast { role:"quit" });

		var viewSubmenu : Array<Dynamic> = [];
		viewSubmenu.push(cast {
			label: "Reload window",
			accelerator: "CmdOrCtrl+R",
			click: function() {
				if( mainWindow!=null )
					mainWindow.reload();
			},
		});
		#if debug
		viewSubmenu.push(cast {
			label: "Dev tools",
			click: function() mainWindow.webContents.toggleDevTools(),
			accelerator: "CmdOrCtrl+Shift+I",
		});
		#end

		var template : Array<Dynamic> = [
			cast { label:"File", submenu:fileSubmenu },
			cast { label:"View", submenu:viewSubmenu },
		];

		mainWindow.setMenu( electron.main.Menu.buildFromTemplate(cast template) );
	}
}
